PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS domains (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain TEXT NOT NULL UNIQUE COLLATE NOCASE,
    registered_at TEXT NOT NULL,
    tld TEXT NOT NULL,
    industry TEXT NOT NULL,
    classification_confidence REAL NOT NULL DEFAULT 0,
    classification_method TEXT NOT NULL DEFAULT 'taxonomy',
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'unknown' CHECK (status IN ('active', 'parking', 'unknown')),
    keywords_json TEXT NOT NULL DEFAULT '[]',
    lead_score INTEGER NOT NULL DEFAULT 0 CHECK (lead_score BETWEEN 0 AND 100),
    score_factors_json TEXT NOT NULL DEFAULT '{}',
    score_explanation TEXT NOT NULL DEFAULT '',
    source_name TEXT NOT NULL DEFAULT 'csv',
    source_type TEXT NOT NULL DEFAULT 'provider' CHECK (source_type IN ('demo', 'provider', 'csv')),
    is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_domains_registered_at ON domains(registered_at DESC);
CREATE INDEX IF NOT EXISTS idx_domains_industry ON domains(industry);
CREATE INDEX IF NOT EXISTS idx_domains_score ON domains(lead_score DESC);
CREATE INDEX IF NOT EXISTS idx_domains_demo ON domains(is_demo);

CREATE TABLE IF NOT EXISTS domain_keywords (
    domain_id INTEGER NOT NULL REFERENCES domains(id) ON DELETE CASCADE,
    keyword TEXT NOT NULL COLLATE NOCASE,
    PRIMARY KEY(domain_id, keyword)
);
CREATE INDEX IF NOT EXISTS idx_domain_keywords_keyword ON domain_keywords(keyword);

CREATE TABLE IF NOT EXISTS saved_leads (
    client_id TEXT NOT NULL,
    domain_id INTEGER NOT NULL REFERENCES domains(id) ON DELETE CASCADE,
    saved_at TEXT NOT NULL,
    PRIMARY KEY(client_id, domain_id)
);
CREATE INDEX IF NOT EXISTS idx_saved_leads_client ON saved_leads(client_id, saved_at DESC);

CREATE TABLE IF NOT EXISTS ingestion_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_name TEXT NOT NULL,
    started_at TEXT NOT NULL,
    finished_at TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('success', 'partial', 'failed')),
    fetched_count INTEGER NOT NULL DEFAULT 0,
    inserted_count INTEGER NOT NULL DEFAULT 0,
    updated_count INTEGER NOT NULL DEFAULT 0,
    rejected_count INTEGER NOT NULL DEFAULT 0,
    error_summary TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_ingestion_runs_finished ON ingestion_runs(finished_at DESC);
