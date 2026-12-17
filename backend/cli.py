"""Explicit, operator-triggered database and ingestion commands."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from .database import DEFAULT_DB_PATH, seed_demo_if_empty
from .ingestion import ingest_configured_provider, ingest_csv


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    init = sub.add_parser("init-db", help="Initialize SQLite and seed demo rows only when empty")
    init.add_argument("--database", default=str(DEFAULT_DB_PATH))
    csv_cmd = sub.add_parser("ingest-csv", help="Validate and import a CSV file")
    csv_cmd.add_argument("path")
    csv_cmd.add_argument("--database", default=str(DEFAULT_DB_PATH))
    csv_cmd.add_argument("--source-name", default=None)
    provider = sub.add_parser("ingest-provider", help="Poll the explicitly configured JSON provider once")
    provider.add_argument("--database", default=str(DEFAULT_DB_PATH))
    args = parser.parse_args()

    if args.command == "init-db":
        created = seed_demo_if_empty(args.database)
        print(json.dumps({"database": str(Path(args.database)), "demoSeedInserted": created}, indent=2))
    elif args.command == "ingest-csv":
        print(json.dumps(ingest_csv(args.path, args.database, args.source_name), indent=2))
    elif args.command == "ingest-provider":
        print(json.dumps(ingest_configured_provider(args.database), indent=2))


if __name__ == "__main__":
    main()
