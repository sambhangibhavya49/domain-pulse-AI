"""SQLite schema and repository helpers for DomainPulse AI."""
from __future__ import annotations

import csv
import json
import os
import re
import sqlite3
from contextlib import closing
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from .classification import CATEGORIES, classify_industry, expand_search_terms, normalize_industry
from .scoring import score_domain

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DB_PATH = Path(os.getenv("DOMAINPULSE_DATABASE", ROOT / "instance" / "domainpulse.sqlite3"))
SCHEMA_PATH = Path(__file__).with_name("schema.sql")
DEMO_CSV = Path(__file__).with_name("data") / "demo_domains.csv"
DOMAIN_RE = re.compile(r"^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$", re.I)
VALID_STATUSES = {"active", "parking", "unknown"}


def utc_now():
    return datetime.now(timezone.utc).replace(microsecond=0)


def parse_datetime(value):
    if isinstance(value, datetime):
        parsed = value
    else:
        text = str(value or "").strip()
        if not text:
            raise ValueError("registeredDate is required")
        try:
            parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
        except ValueError:
            parsed = datetime.combine(date.fromisoformat(text), datetime.min.time())
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc).replace(microsecond=0)


def iso_utc(value):
    return parse_datetime(value).isoformat().replace("+00:00", "Z")


def connect(db_path=None):
    path = Path(db_path or DEFAULT_DB_PATH)
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(str(path), timeout=15)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys=ON")
    connection.execute("PRAGMA busy_timeout=15000")
    return connection


def initialize_database(db_path=None):
    with closing(connect(db_path)) as connection:
        connection.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))
        connection.commit()


def validate_record(raw: dict) -> dict:
    lower = {str(key).strip().casefold(): value for key, value in (raw or {}).items()}
    domain = str(lower.get("domain") or "").strip().rstrip(".").encode("idna").decode("ascii").casefold()
    if not DOMAIN_RE.fullmatch(domain):
        raise ValueError("domain must be a valid fully qualified domain name")

    registered = lower.get("registereddate") or lower.get("registered_at") or lower.get("registration_date") or lower.get("registered date")
    registered_at = iso_utc(registered)
    description = str(lower.get("description") or lower.get("business_description") or "").strip()
    if len(description) > 4000:
        raise ValueError("description exceeds 4000 characters")

    raw_keywords = lower.get("keywords") or ""
    if isinstance(raw_keywords, list):
        keywords = raw_keywords
    else:
        text = str(raw_keywords).strip()
        if text.startswith("["):
            try:
                keywords = json.loads(text)
            except json.JSONDecodeError:
                keywords = re.split(r"[|;,]", text.strip("[]"))
        else:
            keywords = re.split(r"[|;,]", text)
    keywords = list(dict.fromkeys(str(k).strip()[:80] for k in keywords if str(k).strip()))[:40]

    supplied_industry = lower.get("industry")
    industry = normalize_industry(str(supplied_industry)) if supplied_industry else None
    classification = classify_industry(domain, description, keywords)
    if industry not in CATEGORIES:
        industry = classification["industry"]
    else:
        classification = {
            "industry": industry,
            "confidence": max(0.70, classification["confidence"]),
            "evidence": classification["evidence"],
            "method": "provided_label" if supplied_industry else classification["method"],
        }

    # Add classification evidence for search while retaining provider/CSV keywords.
    combined_keywords = list(dict.fromkeys(keywords + classification["evidence"]))
    tld = str(lower.get("tld") or ("." + domain.rsplit(".", 1)[-1])).strip().casefold()
    if not tld.startswith("."):
        tld = "." + tld
    if len(tld) > 64:
        raise ValueError("tld exceeds 64 characters")
    status = str(lower.get("status") or "unknown").strip().casefold()
    if status not in VALID_STATUSES:
        status = "unknown"

    score = score_domain(domain, registered_at, classification["confidence"], classification["evidence"], tld)
    source_name = str(lower.get("source_name") or lower.get("source") or "csv").strip()[:100]
    source_type = str(lower.get("source_type") or "provider").strip().casefold()
    if source_type not in {"demo", "provider", "csv"}:
        source_type = "csv"
    # Demo is never implied by blank data; only explicit demo provenance enables it.
    is_demo = source_type == "demo" or str(lower.get("is_demo", "")).casefold() in {"1", "true", "yes"}

    return {
        "domain": domain,
        "registered_at": registered_at,
        "tld": tld,
        "industry": industry,
        "classification_confidence": classification["confidence"],
        "classification_method": classification["method"],
        "description": description,
        "status": status,
        "keywords": combined_keywords,
        "lead_score": score["score"],
        "score_factors": score["factors"],
        "score_explanation": score["explanation"],
        "source_name": source_name,
        "source_type": source_type,
        "is_demo": is_demo,
    }


def upsert_record(connection, raw: dict, source_name=None, source_type=None):
    data_in = dict(raw)
    if source_name:
        data_in["source_name"] = source_name
    if source_type:
        data_in["source_type"] = source_type
    record = validate_record(data_in)
    now = iso_utc(utc_now())
    cursor = connection.execute(
        """INSERT INTO domains
           (domain, registered_at, tld, industry, classification_confidence,
            classification_method, description, status, keywords_json, lead_score,
            score_factors_json, score_explanation, source_name, source_type, is_demo,
            created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(domain) DO UPDATE SET
             registered_at=excluded.registered_at, tld=excluded.tld,
             industry=excluded.industry, classification_confidence=excluded.classification_confidence,
             classification_method=excluded.classification_method, description=excluded.description,
             status=excluded.status, keywords_json=excluded.keywords_json,
             lead_score=excluded.lead_score, score_factors_json=excluded.score_factors_json,
             score_explanation=excluded.score_explanation, source_name=excluded.source_name,
             source_type=excluded.source_type, is_demo=excluded.is_demo, updated_at=excluded.updated_at""",
        (record["domain"], record["registered_at"], record["tld"], record["industry"],
         record["classification_confidence"], record["classification_method"], record["description"],
         record["status"], json.dumps(record["keywords"], ensure_ascii=False), record["lead_score"],
         json.dumps(record["score_factors"]), record["score_explanation"], record["source_name"],
         record["source_type"], int(record["is_demo"]), now, now),
    )
    domain_id = cursor.lastrowid
    if not domain_id:
        domain_id = connection.execute("SELECT id FROM domains WHERE domain=?", (record["domain"],)).fetchone()[0]
    connection.execute("DELETE FROM domain_keywords WHERE domain_id=?", (domain_id,))
    connection.executemany(
        "INSERT OR IGNORE INTO domain_keywords(domain_id, keyword) VALUES (?, ?)",
        [(domain_id, keyword.casefold()) for keyword in record["keywords"]],
    )
    return domain_id, record


def seed_demo_if_empty(db_path=None):
    initialize_database(db_path)
    with closing(connect(db_path)) as connection:
        count = connection.execute("SELECT COUNT(*) FROM domains").fetchone()[0]
        if count:
            return False
        with DEMO_CSV.open(newline="", encoding="utf-8-sig") as source:
            reader = csv.DictReader(source)
            for row in reader:
                row["source_name"] = "DomainPulse demonstration dataset"
                row["source_type"] = "demo"
                row["is_demo"] = "true"
                upsert_record(connection, row, source_name="DomainPulse demonstration dataset", source_type="demo")
        connection.commit()
        return True


def row_to_api(row):
    if row is None:
        return None
    result = {
        "id": int(row["id"]),
        "domain": row["domain"],
        "industry": row["industry"],
        "registeredDate": row["registered_at"],
        "tld": row["tld"],
        "leadScore": int(row["lead_score"]),
        "description": row["description"],
        "keywords": json.loads(row["keywords_json"] or "[]"),
        "status": row["status"],
        "classificationConfidence": float(row["classification_confidence"]),
        "classificationMethod": row["classification_method"],
        "scoreFactors": json.loads(row["score_factors_json"] or "{}"),
        "scoreExplanation": row["score_explanation"],
        "source": row["source_name"],
        "sourceType": row["source_type"],
        "isDemo": bool(row["is_demo"]),
    }
    return result


def _rows(connection, where="", params=(), order="registered_at DESC, id DESC", limit=None, offset=0):
    sql = "SELECT * FROM domains" + (" WHERE " + where if where else "") + " ORDER BY " + order
    bound = list(params)
    if limit is not None:
        sql += " LIMIT ? OFFSET ?"
        bound.extend([int(limit), int(offset)])
    return connection.execute(sql, bound).fetchall()


def _search_clause(term):
    """Return a parameterized match expression; protect short acronyms from substring noise."""
    like = "%" + term.replace("%", "\\%").replace("_", "\\_") + "%"
    if len(term) > 2:
        return (
            "(LOWER(domain) LIKE ? ESCAPE '\\' OR LOWER(industry) LIKE ? ESCAPE '\\' "
            "OR LOWER(description) LIKE ? ESCAPE '\\' OR LOWER(keywords_json) LIKE ? ESCAPE '\\')",
            [like, like, like, like],
        )

    # A short acronym must be a token, an exact keyword, a leading domain label,
    # or a TLD—not merely a substring (e.g. AI should not match retail).
    patterns = [
        ("LOWER(domain) LIKE ?", term + "%"),
        ("LOWER(domain) LIKE ?", "%\u002e" + term),
        ("LOWER(keywords_json) LIKE ?", '%"' + term + '"%'),
    ]
    separators = [" ", "-", ".", ",", ":", "/", "(", "["]
    patterns.extend(("LOWER(description) LIKE ?", "%" + separator + term + "%") for separator in separators)
    patterns.append(("LOWER(description) LIKE ?", term + "%"))
    clauses = [clause for clause, _ in patterns]
    values = [value for _, value in patterns]
    if term in {"ai", "ml"}:
        clauses.append("industry = 'Artificial Intelligence'")
    return "(" + " OR ".join(clauses) + ")", values


def search_domains(db_path=None, search="", industry="ALL", sort="NEWEST", date_filter="ALL", limit=500, offset=0):
    where_parts = []
    params = []
    normalized_industry = normalize_industry(industry or "ALL")
    if normalized_industry and normalized_industry != "ALL":
        where_parts.append("industry = ?")
        params.append(normalized_industry)

    date_filter = str(date_filter or "ALL").upper()
    windows = {"TODAY": 1, "WEEK": 7, "MONTH": 30}
    if date_filter in windows:
        end = iso_utc(utc_now())
        start = iso_utc(utc_now() - timedelta(days=windows[date_filter]))
        where_parts.append("registered_at >= ? AND registered_at <= ?")
        params.extend([start, end])

    search_terms = expand_search_terms(search)
    if search_terms:
        term_clauses = []
        for term in search_terms:
            clause, values = _search_clause(term)
            term_clauses.append(clause)
            params.extend(values)
        where_parts.append("(" + " OR ".join(term_clauses) + ")")

    where = " AND ".join(where_parts)
    if sort == "SCORE_DESC":
        order = "lead_score DESC, registered_at DESC, id DESC"
    elif sort == "ALPHA_ASC":
        order = "domain COLLATE NOCASE ASC, id ASC"
    else:
        order = "registered_at DESC, id DESC"

    with closing(connect(db_path)) as connection:
        count_row = connection.execute("SELECT COUNT(*) FROM domains" + (" WHERE " + where if where else ""), params).fetchone()
        total = int(count_row[0])
        rows = _rows(connection, where, params, order, min(max(int(limit), 1), 1000), max(int(offset), 0))
        items = [row_to_api(row) for row in rows]

    if search_terms:
        original = " ".join(str(search).casefold().split())
        for item in items:
            text_domain = item["domain"].casefold()
            text = " ".join([text_domain, item["industry"].casefold(), item["description"].casefold(), " ".join(item["keywords"]).casefold()])
            matched = sum(1 for term in search_terms if term in text)
            relevance = min(100, (50 if original and original in text_domain else 0) + min(50, matched * 8))
            item["searchRelevance"] = relevance
    return {"items": items, "total": total, "limit": min(max(int(limit), 1), 1000), "offset": max(int(offset), 0)}


def get_domain(domain_id, db_path=None):
    with closing(connect(db_path)) as connection:
        row = connection.execute("SELECT * FROM domains WHERE id=?", (int(domain_id),)).fetchone()
        return row_to_api(row)


def get_analytics(db_path=None):
    now = utc_now()
    seven_days_ago = now - timedelta(days=6)
    today_cutoff = now - timedelta(hours=24)
    with closing(connect(db_path)) as connection:
        rows = connection.execute("SELECT registered_at, industry, lead_score FROM domains").fetchall()
        latest = connection.execute("SELECT MAX(updated_at) FROM domains").fetchone()[0]
    industry = {name: 0 for name in CATEGORIES}
    trends = { (seven_days_ago.date() + timedelta(days=i)).isoformat(): 0 for i in range(7) }
    high = medium = low = today = 0
    for row in rows:
        if row["industry"] in industry:
            industry[row["industry"]] += 1
        registered = parse_datetime(row["registered_at"])
        if today_cutoff <= registered <= now:
            today += 1
        if registered.date().isoformat() in trends:
            trends[registered.date().isoformat()] += 1
        score = int(row["lead_score"])
        if score >= 80:
            high += 1
        elif score >= 50:
            medium += 1
        else:
            low += 1
    nonzero_industries = sum(1 for value in industry.values() if value)
    return {
        "totalDomains": len(rows),
        "todayCount": today,
        "highLeads": high,
        "industriesCount": nonzero_industries,
        "industryDistribution": industry,
        "dailyTrend": [{"date": day, "count": count} for day, count in trends.items()],
        "scoreDistribution": {"high": high, "medium": medium, "low": low},
        "lastUpdated": latest,
        "dataNote": "Demonstration data; not a live registration feed." if not rows else None,
    }


def get_ticker(limit=6, db_path=None):
    with closing(connect(db_path)) as connection:
        rows = connection.execute("SELECT * FROM domains ORDER BY registered_at DESC, id DESC LIMIT ?", (min(max(int(limit), 1), 20),)).fetchall()
    return [row_to_api(row) for row in rows]


def dataset_status(db_path=None, provider_configured=False):
    with closing(connect(db_path)) as connection:
        demo_count = int(connection.execute("SELECT COUNT(*) FROM domains WHERE is_demo=1").fetchone()[0])
        real_count = int(connection.execute("SELECT COUNT(*) FROM domains WHERE is_demo=0").fetchone()[0])
        last_run = connection.execute("SELECT source_name, finished_at, status FROM ingestion_runs ORDER BY id DESC LIMIT 1").fetchone()
    if real_count and demo_count:
        mode = "mixed"
    elif real_count:
        mode = "provider" if provider_configured else "imported"
    else:
        mode = "demo"
    return {
        "mode": mode,
        "isLive": False,
        "providerConfigured": bool(provider_configured),
        "demoRecords": demo_count,
        "importedRecords": real_count,
        "lastIngestion": dict(last_run) if last_run else None,
        "message": "Demonstration dataset — not real-time." if mode == "demo" else "Imported provider/CSV records — refresh frequency depends on ingestion runs.",
    }


def saved_ids(client_id, db_path=None):
    with closing(connect(db_path)) as connection:
        rows = connection.execute("SELECT domain_id FROM saved_leads WHERE client_id=? ORDER BY saved_at DESC", (client_id,)).fetchall()
    return [int(row[0]) for row in rows]


def get_saved_domains(client_id, db_path=None):
    with closing(connect(db_path)) as connection:
        rows = connection.execute(
            "SELECT d.* FROM saved_leads s JOIN domains d ON d.id=s.domain_id WHERE s.client_id=? ORDER BY s.saved_at DESC",
            (client_id,),
        ).fetchall()
    return [row_to_api(row) for row in rows]


def save_domain(client_id, domain_id, db_path=None):
    with closing(connect(db_path)) as connection:
        exists = connection.execute("SELECT 1 FROM domains WHERE id=?", (int(domain_id),)).fetchone()
        if not exists:
            raise LookupError("Domain record not found")
        connection.execute("INSERT OR IGNORE INTO saved_leads(client_id, domain_id, saved_at) VALUES (?, ?, ?)",
                           (client_id, int(domain_id), iso_utc(utc_now())))
        connection.commit()
    return get_saved_domains(client_id, db_path)


def delete_saved_domain(client_id, domain_id, db_path=None):
    with closing(connect(db_path)) as connection:
        connection.execute("DELETE FROM saved_leads WHERE client_id=? AND domain_id=?", (client_id, int(domain_id)))
        connection.commit()
    return get_saved_domains(client_id, db_path)


def clear_saved_domains(client_id, db_path=None):
    with closing(connect(db_path)) as connection:
        connection.execute("DELETE FROM saved_leads WHERE client_id=?", (client_id,))
        connection.commit()
    return []


def record_ingestion(db_path, source_name, status, counts, error_summary=""):
    now = iso_utc(utc_now())
    with closing(connect(db_path)) as connection:
        connection.execute(
            "INSERT INTO ingestion_runs(source_name, started_at, finished_at, status, fetched_count, inserted_count, updated_count, rejected_count, error_summary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (str(source_name)[:100], now, now, status, int(counts.get("fetched", 0)), int(counts.get("inserted", 0)),
             int(counts.get("updated", 0)), int(counts.get("rejected", 0)), str(error_summary)[:2000]),
        )
        connection.commit()
