from __future__ import annotations

import csv
from io import StringIO

import pytest

from backend.app import create_app
from backend.classification import CATEGORIES, classify_industry, expand_search_terms
from backend.database import connect, get_domain
from backend.ingestion import ingest_csv
from backend.scoring import score_domain


@pytest.fixture()
def app(tmp_path):
    database = tmp_path / "test.sqlite3"
    application = create_app({
        "TESTING": True,
        "DATABASE": str(database),
        "SEED_DEMO": True,
    })
    application.config["TEST_DATABASE"] = str(database)
    return application


@pytest.fixture()
def client(app):
    return app.test_client()


def test_single_origin_serves_frontend_and_scripts(client):
    assert client.get("/").status_code == 200
    assert b"DomainPulse AI" in client.get("/").data
    assert client.get("/app.js").status_code == 200
    assert client.get("/style.css").status_code == 200


def test_health_marks_seeded_dataset_as_demo_and_not_live(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.get_json()
    assert body["mode"] == "demo"
    assert body["isLive"] is False
    assert body["demoRecords"] == 21
    assert body["importedRecords"] == 0


def test_domains_default_shape_and_score_bounds(client):
    body = client.get("/api/domains").get_json()
    assert body["total"] == 21
    assert len(body["items"]) == 21
    record = body["items"][0]
    assert {"id", "domain", "industry", "registeredDate", "tld", "leadScore", "description", "keywords", "status", "scoreFactors", "isDemo"} <= record.keys()
    assert all(0 <= item["leadScore"] <= 100 and item["isDemo"] for item in body["items"])


def test_search_expands_fintech_synonyms_and_limits_results(client):
    body = client.get("/api/domains?search=FinTech").get_json()
    assert body["total"] >= 3
    assert any(item["industry"] == "Finance" for item in body["items"])
    assert "finance" in expand_search_terms("FinTech")


def test_ai_is_not_a_substring_search_for_retail(client):
    body = client.get("/api/domains?search=AI").get_json()
    domains = {item["domain"] for item in body["items"]}
    assert "aiventures.io" in domains
    assert "shopflow.store" not in domains
    assert "marketpulse.shop" not in domains


def test_filter_sort_and_date_window(client):
    body = client.get("/api/domains?industry=Finance&sort=SCORE_DESC&dateFilter=MONTH").get_json()
    assert body["total"] == 3
    assert all(item["industry"] == "Finance" for item in body["items"])
    assert [item["leadScore"] for item in body["items"]] == sorted([item["leadScore"] for item in body["items"]], reverse=True)


def test_invalid_filter_and_pagination_are_rejected(client):
    assert client.get("/api/domains?dateFilter=YEAR").status_code == 400
    assert client.get("/api/domains?sort=RANDOM").status_code == 400
    assert client.get("/api/domains?limit=0").status_code == 400
    assert client.get("/api/domains?search=" + "x" * 201).status_code == 400


def test_domain_inspect_returns_score_factors(client):
    item = client.get("/api/domains").get_json()["items"][0]
    response = client.get(f"/api/domains/{item['id']}")
    assert response.status_code == 200
    body = response.get_json()
    assert body["domain"] == item["domain"]
    assert set(body["scoreFactors"]) == {"recency", "categoryEvidence", "classificationConfidence", "domainQuality", "tldSignal"}
    assert client.get("/api/domains/999999").status_code == 404


def test_analytics_match_database_records(client):
    data = client.get("/api/analytics").get_json()
    assert data["totalDomains"] == 21
    assert data["industriesCount"] == 7
    assert sum(data["industryDistribution"].values()) == 21
    assert len(data["dailyTrend"]) == 7
    assert data["highLeads"] == data["scoreDistribution"]["high"]
    assert sum(data["scoreDistribution"].values()) == 21


def test_saved_leads_are_persistent_and_scoped_to_client(client):
    domain_id = client.get("/api/domains").get_json()["items"][0]["id"]
    headers_a = {"X-Client-ID": "client-test-a-123"}
    headers_b = {"X-Client-ID": "client-test-b-456"}
    assert client.get("/api/saved-leads", headers=headers_a).get_json()["total"] == 0
    saved = client.post("/api/saved-leads", json={"domain_id": domain_id}, headers=headers_a)
    assert saved.status_code == 201
    assert saved.get_json()["ids"] == [domain_id]
    assert client.post("/api/saved-leads", json={"domain_id": domain_id}, headers=headers_a).get_json()["total"] == 1
    assert client.get("/api/saved-leads", headers=headers_b).get_json()["total"] == 0
    assert client.delete(f"/api/saved-leads/{domain_id}", headers=headers_a).get_json()["total"] == 0
    assert client.post("/api/saved-leads", json={"domain_id": 99999}, headers=headers_a).status_code == 404


def test_saved_leads_export_is_csv_and_handles_download(client):
    records = client.get("/api/domains").get_json()["items"]
    headers = {"X-Client-ID": "client-export-123"}
    client.post("/api/saved-leads", json={"domain_id": records[0]["id"]}, headers=headers)
    response = client.get("/api/saved-leads/export.csv", headers=headers)
    assert response.status_code == 200
    assert response.mimetype == "text/csv"
    rows = list(csv.reader(StringIO(response.get_data(as_text=True))))
    assert rows[0][0:3] == ["ID", "Domain", "Industry"]
    assert rows[1][1] == records[0]["domain"]
    assert rows[1][-1] == "yes"


def test_saved_leads_reject_missing_client_id(client):
    assert client.get("/api/saved-leads").status_code == 400
    assert client.delete("/api/saved-leads").status_code == 400


def test_classifier_uses_seven_categories_and_synonyms():
    assert set(CATEGORIES) == {"Healthcare", "Artificial Intelligence", "Finance", "Education", "Technology", "Renewable Energy", "E-commerce"}
    assert classify_industry("example.test", "telemedicine patient diagnostics") ["industry"] == "Healthcare"
    assert classify_industry("example.test", "neural network model training") ["industry"] == "Artificial Intelligence"
    assert classify_industry("example.test", "solar energy storage") ["industry"] == "Renewable Energy"


def test_score_is_bounded_and_factors_are_documented():
    result = score_domain("fresh.ai", "2026-12-15T10:00:00Z", 0.8, ["neural", "machine learning"], ".ai")
    assert 0 <= result["score"] <= 100
    assert set(result["factors"]) == {"recency", "categoryEvidence", "classificationConfidence", "domainQuality", "tldSignal"}
    assert sum(result["factors"].values()) >= result["score"] - 1


def test_csv_ingestion_validates_and_upserts(tmp_path):
    csv_path = tmp_path / "records.csv"
    csv_path.write_text(
        "domain,registered_at,industry,description,keywords,status\n"
        "newclinic.example,2026-12-16T09:00:00Z,Healthcare,Telemedicine services,healthcare|telemedicine,unknown\n"
        "bad value,2026-12-16T09:00:00Z,Technology,Invalid domain,cloud,unknown\n",
        encoding="utf-8",
    )
    database = tmp_path / "ingest.sqlite3"
    result = ingest_csv(csv_path, database, source_name="pytest CSV")
    assert result["fetched"] == 2
    assert result["inserted"] == 1
    assert result["rejected"] == 1
    from backend.database import get_domain
    # Fresh DB IDs begin at 1 for the imported-only test database.
    assert get_domain(1, database)["domain"] == "newclinic.example"


def test_demo_seed_does_not_overwrite_existing_records(tmp_path):
    database = tmp_path / "seed.sqlite3"
    from backend.database import seed_demo_if_empty
    assert seed_demo_if_empty(database) is True
    assert seed_demo_if_empty(database) is False
