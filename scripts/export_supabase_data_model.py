#!/usr/bin/env python3
"""Export the Supabase data model into a local JSON file.

The script calls the Supabase `pg_meta` REST endpoints to retrieve metadata
about tables, views, foreign-key constraints, functions and enumerated types.

Requirements
------------
- Python 3.9+
- `requests` (`pip install requests`)

Authentication
--------------
Set the following environment variables or pass them via CLI flags:

- `SUPABASE_URL`: Base URL of the Supabase project (e.g.,
  `https://abccompany.supabase.co`).
- `SUPABASE_SERVICE_ROLE_KEY`: Service role key for the project. A service role
  key is required because `pg_meta` endpoints rely on elevated privileges.

Usage
-----

Export to `supabase_data_model.json` using environment variables:

    SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... python export_supabase_data_model.py

Export to a custom location:

    python export_supabase_data_model.py \
        --supabase-url https://abccompany.supabase.co \
        --supabase-key <SERVICE_ROLE_KEY> \
        --output ./backups/data_model.json
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Optional

import requests


PG_META_ENDPOINTS = {
    "tables": {"path": "tables"},
    "views": {"path": "views"},
    "foreign_keys": {"path": "foreign_key_constraints"},
    "functions": {"path": "functions"},
    "enums": {"path": "types", "params": {"type": "enum"}},
}


def normalize_supabase_url(url: str) -> str:
    """Ensure the Supabase URL is absolute and has no trailing slash."""

    normalized = url.strip()
    if not normalized:
        raise ValueError("Supabase URL cannot be empty")

    if not normalized.startswith(("http://", "https://")):
        normalized = f"https://{normalized}"

    return normalized.rstrip("/")


def fetch_pg_meta(
    base_url: str,
    api_key: str,
    endpoint: str,
    params: Optional[Dict[str, Any]] = None,
) -> Any:
    """Fetch a single pg_meta endpoint and return the parsed JSON response."""

    url = f"{base_url}/rest/v1/pg_meta/{endpoint}"
    headers = {
        "apikey": api_key,
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    response = requests.get(url, headers=headers, params=params, timeout=30)
    response.raise_for_status()
    return response.json()


def build_metadata_export(base_url: str, api_key: str) -> Dict[str, Any]:
    """Aggregate metadata from all configured pg_meta endpoints."""

    export: Dict[str, Any] = {
        "project_url": base_url,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "metadata": {},
    }

    for label, config in PG_META_ENDPOINTS.items():
        export["metadata"][label] = fetch_pg_meta(
            base_url=base_url,
            api_key=api_key,
            endpoint=config["path"],
            params=config.get("params"),
        )

    return export


def parse_args(argv: Optional[list[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Export Supabase pg_meta metadata into a JSON file.",
    )

    parser.add_argument(
        "--supabase-url",
        default=os.environ.get("SUPABASE_URL"),
        help="Supabase project URL (defaults to SUPABASE_URL).",
    )
    parser.add_argument(
        "--supabase-key",
        default=os.environ.get("SUPABASE_SERVICE_ROLE_KEY"),
        help="Supabase service role key (defaults to SUPABASE_SERVICE_ROLE_KEY).",
    )
    parser.add_argument(
        "--output",
        default="supabase_data_model.json",
        help="Path to the output JSON file (default: supabase_data_model.json).",
    )

    return parser.parse_args(argv)


def main(argv: Optional[list[str]] = None) -> int:
    args = parse_args(argv)

    if not args.supabase_url:
        print(
            "Error: Supabase URL missing. Set SUPABASE_URL or pass --supabase-url.",
            file=sys.stderr,
        )
        return 1

    if not args.supabase_key:
        print(
            "Error: Supabase service role key missing. Set SUPABASE_SERVICE_ROLE_KEY "
            "or pass --supabase-key.",
            file=sys.stderr,
        )
        return 1

    try:
        base_url = normalize_supabase_url(args.supabase_url)
    except ValueError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    try:
        metadata_export = build_metadata_export(base_url, args.supabase_key)
    except requests.HTTPError as exc:
        response = exc.response
        details = ""
        if response is not None:
            try:
                payload = response.json()
                details = json.dumps(payload, indent=2)
            except ValueError:
                details = response.text
        message = (
            f"Supabase request failed with status {response.status_code if response else 'unknown'}:"
        )
        print(message, file=sys.stderr)
        if details:
            print(details, file=sys.stderr)
        return 1
    except requests.RequestException as exc:
        print(f"Network error while contacting Supabase: {exc}", file=sys.stderr)
        return 1

    output_path = Path(args.output)
    if output_path.parent != Path(""):
        output_path.parent.mkdir(parents=True, exist_ok=True)

    with output_path.open("w", encoding="utf-8") as fp:
        json.dump(metadata_export, fp, indent=2, sort_keys=True)
        fp.write("\n")

    print(f"Supabase data model exported to {output_path.resolve()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

