# Demo dataset

`demo_domains.csv` is a copy of the frontend's illustrative 21-row mock set. It is inserted only when the database is empty and every row is tagged in SQLite as `source_type=demo` / `is_demo=1`. These examples are **not verified registrations, businesses, or real-time provider observations**. The API health and UI status badge identify demo mode until records are imported from an explicitly configured source.

Provider/CSV records use the same basic columns: `domain`, `registered_at` (ISO 8601 recommended), optional `tld`, `industry`, `description`, `keywords` (pipe-separated, semicolon-separated, or JSON array), and optional `status` (`active`, `parking`, `unknown`). Imported records are validated and their lead score is recalculated.
