"""Flask API and same-origin static frontend server for DomainPulse AI."""
from __future__ import annotations

import csv
import io
import os
import re
from contextlib import closing
from pathlib import Path

from flask import Flask, Response, abort, jsonify, request, send_from_directory
from werkzeug.exceptions import HTTPException

from .database import (
    DEFAULT_DB_PATH,
    clear_saved_domains,
    connect,
    dataset_status,
    get_analytics,
    get_domain,
    get_saved_domains,
    get_ticker,
    initialize_database,
    save_domain,
    search_domains,
    seed_demo_if_empty,
    saved_ids,
    delete_saved_domain,
)

PROJECT_ROOT = Path(__file__).resolve().parents[1]
CLIENT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{8,80}$")


def _csv_safe(value):
    text = "" if value is None else str(value)
    if text[:1] in {"=", "+", "-", "@", "\t", "\r"}:
        text = "'" + text
    return text


def create_app(test_config=None):
    try:
        from dotenv import load_dotenv
        load_dotenv(PROJECT_ROOT / ".env", override=False)
    except ImportError:
        pass

    app = Flask(__name__)
    app.config.from_mapping(
        DATABASE=str(os.getenv("DOMAINPULSE_DATABASE", DEFAULT_DB_PATH)),
        SEED_DEMO=os.getenv("DOMAINPULSE_SEED_DEMO", "true").casefold() in {"1", "true", "yes", "on"},
        MAX_CONTENT_LENGTH=2 * 1024 * 1024,
    )
    if test_config:
        app.config.update(test_config)

    initialize_database(app.config["DATABASE"])
    if app.config["SEED_DEMO"]:
        seed_demo_if_empty(app.config["DATABASE"])

    def db_path():
        return app.config["DATABASE"]

    def client_id():
        value = request.headers.get("X-Client-ID", "").strip()
        if not CLIENT_ID_RE.fullmatch(value):
            return None
        return value

    @app.get("/")
    def index():
        return send_from_directory(PROJECT_ROOT, "index.html")

    @app.get("/<path:asset>")
    def frontend_asset(asset):
        # Keep static serving intentionally restricted to the committed frontend assets.
        if asset not in {"app.js", "style.css"}:
            abort(404)
        return send_from_directory(PROJECT_ROOT, asset)

    @app.get("/api/health")
    def health():
        try:
            with closing(connect(db_path())) as connection:
                connection.execute("SELECT 1").fetchone()
            provider_configured = bool(os.getenv("DOMAIN_PROVIDER_URL", "").strip())
            data = dataset_status(db_path(), provider_configured)
            return jsonify({"ok": True, "service": "DomainPulse AI", **data})
        except Exception:
            app.logger.exception("Health check failed")
            return jsonify({"ok": False, "error": {"code": "database_unavailable", "message": "Database is unavailable."}}), 503

    @app.get("/api/domains")
    def domains():
        try:
            limit = int(request.args.get("limit", "500"))
            offset = int(request.args.get("offset", "0"))
            if limit < 1 or limit > 1000 or offset < 0:
                raise ValueError
        except ValueError:
            return jsonify({"error": {"code": "invalid_pagination", "message": "limit must be 1–1000 and offset must be non-negative."}}), 400
        date_filter = request.args.get("dateFilter", request.args.get("date_filter", "ALL")).upper()
        if date_filter not in {"ALL", "TODAY", "WEEK", "MONTH"}:
            return jsonify({"error": {"code": "invalid_date_filter", "message": "dateFilter must be ALL, TODAY, WEEK, or MONTH."}}), 400
        sort = request.args.get("sort", "NEWEST").upper()
        if sort not in {"NEWEST", "SCORE_DESC", "ALPHA_ASC"}:
            return jsonify({"error": {"code": "invalid_sort", "message": "sort must be NEWEST, SCORE_DESC, or ALPHA_ASC."}}), 400
        query = request.args.get("search", request.args.get("q", ""))
        if len(query) > 200:
            return jsonify({"error": {"code": "query_too_long", "message": "Search query is limited to 200 characters."}}), 400
        industry = request.args.get("industry", "ALL")
        data = search_domains(db_path(), query, industry, sort, date_filter, limit, offset)
        return jsonify(data)

    @app.get("/api/domains/<int:domain_id>")
    def domain_detail(domain_id):
        record = get_domain(domain_id, db_path())
        if record is None:
            return jsonify({"error": {"code": "not_found", "message": "Domain record not found."}}), 404
        return jsonify(record)

    @app.get("/api/analytics")
    def analytics():
        return jsonify(get_analytics(db_path()))

    @app.get("/api/ticker")
    def ticker():
        try:
            limit = int(request.args.get("limit", "6"))
            if not 1 <= limit <= 20:
                raise ValueError
        except ValueError:
            return jsonify({"error": {"code": "invalid_limit", "message": "limit must be 1–20."}}), 400
        status = dataset_status(db_path(), bool(os.getenv("DOMAIN_PROVIDER_URL", "").strip()))
        return jsonify({"items": get_ticker(limit, db_path()), "mode": status["mode"], "isLive": False})

    @app.get("/api/saved-leads")
    def saved_leads_list():
        key = client_id()
        if not key:
            return jsonify({"error": {"code": "client_id_required", "message": "Send a valid X-Client-ID header."}}), 400
        items = get_saved_domains(key, db_path())
        return jsonify({"items": items, "ids": [item["id"] for item in items], "total": len(items)})

    @app.post("/api/saved-leads")
    def saved_lead_create():
        key = client_id()
        if not key:
            return jsonify({"error": {"code": "client_id_required", "message": "Send a valid X-Client-ID header."}}), 400
        body = request.get_json(silent=True)
        if not isinstance(body, dict):
            return jsonify({"error": {"code": "invalid_json", "message": "A JSON object with domain_id is required."}}), 400
        try:
            domain_id = int(body.get("domain_id"))
            if domain_id < 1:
                raise ValueError
        except (TypeError, ValueError):
            return jsonify({"error": {"code": "invalid_domain_id", "message": "domain_id must be a positive integer."}}), 400
        try:
            items = save_domain(key, domain_id, db_path())
        except LookupError:
            return jsonify({"error": {"code": "not_found", "message": "Domain record not found."}}), 404
        return jsonify({"items": items, "ids": [item["id"] for item in items], "total": len(items)}), 201

    @app.delete("/api/saved-leads/<int:domain_id>")
    def saved_lead_delete(domain_id):
        key = client_id()
        if not key:
            return jsonify({"error": {"code": "client_id_required", "message": "Send a valid X-Client-ID header."}}), 400
        items = delete_saved_domain(key, domain_id, db_path())
        return jsonify({"items": items, "ids": [item["id"] for item in items], "total": len(items)})

    @app.delete("/api/saved-leads")
    def saved_leads_clear():
        key = client_id()
        if not key:
            return jsonify({"error": {"code": "client_id_required", "message": "Send a valid X-Client-ID header."}}), 400
        clear_saved_domains(key, db_path())
        return jsonify({"items": [], "ids": [], "total": 0})

    @app.get("/api/saved-leads/export.csv")
    def saved_leads_export():
        key = client_id()
        if not key:
            return jsonify({"error": {"code": "client_id_required", "message": "Send a valid X-Client-ID header."}}), 400
        items = get_saved_domains(key, db_path())
        if not items:
            return jsonify({"error": {"code": "no_saved_leads", "message": "No saved leads to export."}}), 404
        output = io.StringIO(newline="")
        writer = csv.writer(output, lineterminator="\r\n")
        writer.writerow(["ID", "Domain", "Industry", "TLD", "Lead Score", "Registered Date", "Description", "Keywords", "Data Source", "Demo Data"])
        for item in items:
            writer.writerow([_csv_safe(item["id"]), _csv_safe(item["domain"]), _csv_safe(item["industry"]),
                             _csv_safe(item["tld"]), _csv_safe(item["leadScore"]), _csv_safe(item["registeredDate"]),
                             _csv_safe(item["description"]), _csv_safe("; ".join(item["keywords"])),
                             _csv_safe(item["source"]), "yes" if item["isDemo"] else "no"])
        return Response(output.getvalue(), mimetype="text/csv; charset=utf-8", headers={
            "Content-Disposition": "attachment; filename=domainpulse-saved-leads.csv",
            "Cache-Control": "no-store",
        })

    @app.errorhandler(HTTPException)
    def http_error(error):
        return jsonify({"error": {"code": error.name.lower().replace(" ", "_"), "message": error.description}}), error.code

    @app.errorhandler(Exception)
    def unexpected_error(error):
        app.logger.exception("Unhandled request error")
        return jsonify({"error": {"code": "internal_error", "message": "An unexpected server error occurred."}}), 500

    return app
