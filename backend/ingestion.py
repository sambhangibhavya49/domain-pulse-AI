"""CSV and configurable HTTP JSON ingestion adapters. No provider is assumed or called by default."""
from __future__ import annotations

import json
import os
import ssl
import urllib.error
import urllib.parse
import urllib.request
from contextlib import closing
from pathlib import Path

from .database import connect, initialize_database, record_ingestion, upsert_record

MAX_PROVIDER_BYTES = 10 * 1024 * 1024


def _save_rows(rows, db_path, source_name, source_type):
    initialize_database(db_path)
    counts = {"fetched": 0, "inserted": 0, "updated": 0, "rejected": 0}
    errors = []
    with closing(connect(db_path)) as connection:
        try:
            for number, original in enumerate(rows, start=1):
                counts["fetched"] += 1
                row = dict(original)
                row["source_type"] = source_type
                row["source_name"] = source_name
                row["is_demo"] = "true" if source_type == "demo" else "false"
                domain = str(row.get("domain", "")).strip().rstrip(".").casefold()
                existed = connection.execute("SELECT 1 FROM domains WHERE domain=? COLLATE NOCASE", (domain,)).fetchone()
                try:
                    upsert_record(connection, row, source_name=source_name, source_type=source_type)
                    counts["updated" if existed else "inserted"] += 1
                except (ValueError, TypeError, UnicodeError) as exc:
                    counts["rejected"] += 1
                    if len(errors) < 20:
                        errors.append(f"row {number}: {exc}")
            connection.commit()
        except Exception:
            connection.rollback()
            raise
    status = "failed" if counts["fetched"] and not (counts["inserted"] + counts["updated"]) else ("partial" if counts["rejected"] else "success")
    record_ingestion(db_path, source_name, status, counts, "; ".join(errors))
    return {"status": status, **counts, "errors": errors}


def ingest_csv(path, db_path=None, source_name=None, source_type="csv"):
    import csv
    csv_path = Path(path).expanduser().resolve()
    if not csv_path.is_file():
        raise FileNotFoundError(f"CSV file not found: {csv_path}")
    if csv_path.stat().st_size > 25 * 1024 * 1024:
        raise ValueError("CSV file exceeds the 25 MB ingestion limit")
    with csv_path.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        if not reader.fieldnames or not any(name.strip().casefold() == "domain" for name in reader.fieldnames):
            raise ValueError("CSV must include a 'domain' column")
        rows = list(reader)
    if len(rows) > 100_000:
        raise ValueError("CSV exceeds the 100,000 record ingestion limit")
    return _save_rows(rows, db_path, source_name or f"CSV: {csv_path.name}", source_type)


def _extract_feed_rows(payload, records_path="domains"):
    if isinstance(payload, list):
        return payload
    if not isinstance(payload, dict):
        raise ValueError("Provider JSON response must be an array or object")
    value = payload
    for component in str(records_path or "domains").split("."):
        if not component:
            continue
        if not isinstance(value, dict) or component not in value:
            raise ValueError(f"Provider response is missing configured records path '{records_path}'")
        value = value[component]
    if not isinstance(value, list):
        raise ValueError("Configured provider records path must point to a JSON array")
    normalized = []
    for item in value:
        if not isinstance(item, dict):
            continue
        row = dict(item)
        aliases = {
            "registrationDate": "registered_at", "registeredDate": "registered_at",
            "registration_date": "registered_at", "created_at": "registered_at",
            "createdAt": "registered_at", "name": "domain", "fqdn": "domain",
            "business_description": "description", "categories": "industry",
        }
        for old, new in aliases.items():
            if new not in row and old in row:
                row[new] = row[old]
        normalized.append(row)
    return normalized


def ingest_configured_provider(db_path=None):
    """Pull one explicitly configured JSON feed. Nothing runs automatically."""
    url = os.getenv("DOMAIN_PROVIDER_URL", "").strip()
    if not url:
        raise RuntimeError("DOMAIN_PROVIDER_URL is not configured; use CSV ingestion or set the provider URL first")
    parts = urllib.parse.urlparse(url)
    if parts.scheme != "https" and not (parts.scheme == "http" and parts.hostname in {"localhost", "127.0.0.1"}):
        raise ValueError("Provider URL must use HTTPS (HTTP is allowed only for localhost development)")
    if parts.username or parts.password:
        raise ValueError("Do not embed credentials in DOMAIN_PROVIDER_URL; use DOMAIN_PROVIDER_API_KEY")

    headers = {"Accept": "application/json", "User-Agent": "DomainPulseAI/1.0"}
    api_key = os.getenv("DOMAIN_PROVIDER_API_KEY", "").strip()
    auth_header = os.getenv("DOMAIN_PROVIDER_AUTH_HEADER", "Authorization").strip() or "Authorization"
    if api_key:
        headers[auth_header] = f"Bearer {api_key}" if auth_header.casefold() == "authorization" else api_key
    request = urllib.request.Request(url, headers=headers, method="GET")
    timeout = max(3, min(int(os.getenv("DOMAIN_PROVIDER_TIMEOUT_SECONDS", "20")), 60))
    try:
        with urllib.request.urlopen(request, timeout=timeout, context=ssl.create_default_context()) as response:
            body = response.read(MAX_PROVIDER_BYTES + 1)
            if len(body) > MAX_PROVIDER_BYTES:
                raise ValueError("Provider response exceeds the 10 MB limit")
            payload = json.loads(body.decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"Provider returned HTTP {exc.code}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Could not reach configured provider: {exc.reason}") from exc

    rows = _extract_feed_rows(payload, os.getenv("DOMAIN_PROVIDER_RECORDS_PATH", "domains"))
    if len(rows) > 100_000:
        raise ValueError("Provider response exceeds the 100,000 record limit")
    source_name = os.getenv("DOMAIN_PROVIDER_NAME", "Configured JSON provider")[:100]
    result = _save_rows(rows, db_path, source_name, "provider")
    result["provider"] = source_name
    return result
