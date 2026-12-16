# DomainPulse AI

A college-project prototype for exploring newly registered domain names as research leads. The Flask application serves the existing frontend and JSON API from one localhost origin, backed by SQLite.

> **Data disclaimer:** The bundled 21-row dataset is copied from the original frontend mock examples and is explicitly tagged as demonstration data. It is not a verified registration feed, is not real-time, and does not establish that a business exists. A real provider is not configured by default. The UI status badge and API health response state the active data mode.

## Windows / VS Code setup

1. Install Python 3.10 or later and the Python extension in VS Code. Open the repository folder.
2. In the VS Code terminal, create and activate a virtual environment:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   ```

   If PowerShell blocks activation, run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` in that terminal, then activate again. Alternatively, use `\.venv\Scripts\python.exe` directly.
3. Copy `.env.example` to `.env` if you want to change local settings. The defaults use `instance/domainpulse.sqlite3` and seed the labeled demo records only if the database is empty.
4. Initialize explicitly (optional; the application also initializes a fresh database on startup):

   ```powershell
   python init_db.py
   ```
5. Start the complete application:

   ```powershell
   python run.py
   ```

6. Open **http://127.0.0.1:5000/**. The UI, `app.js`, `style.css`, and `/api/*` requests use the same origin. Stop the development server with Ctrl+C.

The development server is for local review, not public production hosting. For a deployment, use a production WSGI server, HTTPS, authentication, and appropriate network controls. The demo's anonymous saved-lead client key is not an authentication mechanism.

## Data ingestion

### CSV

The importer accepts a CSV with a `domain` column and a registration date under `registered_at`, `registeredDate`, `registered date`, or `registration_date`. Recommended fields are `domain,registered_at,tld,industry,description,keywords,status`; keywords may be pipe-, comma-, or semicolon-separated, or a JSON array. Dates should be ISO 8601 with timezone. Records are validated, normalized, classified/scored, and upserted by normalized fully-qualified domain.

```powershell
python -m backend.cli ingest-csv .\path\to\registrations.csv --source-name "Approved export"
```

A successful import records provenance, counts, and errors in `ingestion_runs`. Invalid rows are rejected with bounded error details; valid rows are retained. CSV data is treated as imported data, not as a live feed.

### Configurable HTTPS JSON provider

No provider is selected on the user's behalf. After choosing a provider whose terms permit this use, configure `.env`:

```dotenv
DOMAIN_PROVIDER_NAME=Chosen provider
DOMAIN_PROVIDER_URL=https://provider.example/api/registrations
DOMAIN_PROVIDER_API_KEY=your-token
DOMAIN_PROVIDER_AUTH_HEADER=Authorization
DOMAIN_PROVIDER_RECORDS_PATH=domains
DOMAIN_PROVIDER_TIMEOUT_SECONDS=20
```

The generic adapter expects either a JSON array of records or an object with an array at the configured records path (default `domains`). Record fields can use the CSV names or common aliases such as `fqdn`, `name`, `created_at`, and `registration_date`. HTTPS is required except for localhost development. The application **does not poll automatically**; run one explicit poll after configuring the source:

```powershell
python -m backend.cli ingest-provider
```

Configure a compliant scheduled job separately if recurring ingestion is wanted. Do not put credentials in source control. The provider adapter cannot guarantee provider freshness or completeness; the last ingestion time is available from `/api/health`.

## Classification and search

The deterministic baseline maps text and supplied keywords to Healthcare, Artificial Intelligence, Finance, Education, Technology, Renewable Energy, and E-commerce, including common synonyms (for example AI / machine learning, FinTech / payments, edtech / learning, and solar / clean energy). Supplied, recognized category labels are retained with provenance. Unknown generic records use a low-confidence Technology fallback; confidence and method are stored and returned.

The repository does **not** contain a sufficiently representative reviewed ML training corpus. Accordingly, no trained model is falsely claimed or enabled. An optional TF-IDF + logistic-regression pipeline can be trained after collecting at least 10 reviewed examples in every supported category. Install optional packages with `pip install -r requirements-ml.txt`, then:

```powershell
python -m backend.train_classifier .\reviewed_industries.csv --output backend\data\industry_model.joblib
```

The CSV needs `text,industry` columns. Set `INDUSTRY_MODEL_PATH` in `.env` to that model to opt in. Demo rows should not be used as if they were verified labeled examples. If the model is absent, invalid, or low confidence, the deterministic taxonomy is used.

Search checks domain, industry, description, and keywords, with a bounded synonym expansion. Date filters are rolling UTC windows: TODAY = last 24 hours, WEEK = last 7 days, MONTH = last 30 days. Sorting supports NEWEST, SCORE_DESC, and ALPHA_ASC.

## Lead-score calculation

Scores are heuristic research-priority signals from 0–100, not a probability of company formation, business success, or verified commercial viability. The five factors sum to 100:

| Factor | Maximum | Calculation |
|---|---:|---|
| Registration recency | 30 | Linear decay over 30 days: `30 × max(0, 1 − age_days / 30)` |
| Category evidence | 30 | 7.5 points per distinct taxonomy evidence phrase, capped at 30 |
| Classification confidence | 20 | `20 × classifier confidence` (0–1) |
| Domain lexical quality | 10 | Starts at 10, reduced for out-of-range label length, hyphen, digit, or invalid characters |
| TLD signal | 10 | 10 for common `.com`, `.ai`, `.io`, `.tech`; 7 for other TLDs |

The modal receives component values and an explanation. Weights are transparent and may require calibration against reviewed outcomes; TLD score is a broad heuristic only.

## REST API

All endpoints are same-origin under `/api` and return JSON errors shaped as `{"error":{"code":"...","message":"..."}}` except CSV export.

- `GET /api/health` — SQLite availability, dataset mode, demo/imported counts, provider configuration, and last ingestion.
- `GET /api/domains?search=...&industry=...&sort=NEWEST&dateFilter=ALL&limit=500&offset=0` — filtered records with `{items,total,limit,offset}`. `q` is an alias for `search`.
- `GET /api/domains/<id>` — record details, score factors, source, and demo flag.
- `GET /api/analytics` — total, last-24-hour count, high leads (score ≥80), category distribution, seven-day trend, and score tiers.
- `GET /api/ticker?limit=6` — latest stored records; `isLive` is always false because ingestion is an explicit process, not a streaming guarantee.
- `GET /api/saved-leads` — saved records for the caller's `X-Client-ID`.
- `POST /api/saved-leads` with `{"domain_id": 1}` — idempotently save a record.
- `DELETE /api/saved-leads/<id>` and `DELETE /api/saved-leads` — remove one or clear all saved records.
- `GET /api/saved-leads/export.csv` — scoped CSV export with spreadsheet-formula escaping.

The browser generates a random persistent `X-Client-ID` to scope prototype saved leads. It is not authentication or access control. Do not expose this prototype as a multi-user service without real authentication and authorization.

## Database

SQLite schema is in `backend/schema.sql`. `domains` stores normalized registration records, classification/scoring provenance, and source flags; `domain_keywords` indexes keywords; `saved_leads` persists records per anonymous client key; and `ingestion_runs` records import outcomes. Database files live under ignored `instance/`; no database is committed. `python init_db.py` is safe to rerun and does not overwrite an existing populated database.

## Tests

```powershell
python -m pytest -q
```

Tests use temporary SQLite databases and do not call a real provider or mutate the local project database. JavaScript syntax can be checked with `node --check app.js`.
