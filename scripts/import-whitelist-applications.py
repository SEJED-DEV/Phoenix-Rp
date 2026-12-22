#!/usr/bin/env python3
"""One-time import of historical whitelist applications from the legacy SQLite DB.

Reads SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY
from the environment. Never prints secrets or full answer bodies.
"""

import argparse
import json
import os
import sqlite3
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

DEFAULT_SOURCE_DB = "/var/www/phoenix-site/data/tickets.db"
DEFAULT_FORM_SLUG = "whitelist"
BATCH_SIZE = 10


def iso_timestamp(value):
    """Normalise SQLite/PostgREST datetime strings to ISO UTC with a trailing Z."""
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    try:
        dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except ValueError:
        pass
    for fmt in ("%Y-%m-%d %H:%M:%S.%f", "%Y-%m-%d %H:%M:%S", "%Y-%m-%d"):
        try:
            dt = datetime.strptime(text, fmt).replace(tzinfo=timezone.utc)
            return dt.strftime("%Y-%m-%dT%H:%M:%SZ")
        except ValueError:
            continue
    return None


def parse_answers(value):
    if isinstance(value, dict):
        return value
    if isinstance(value, str) and value.strip():
        try:
            parsed = json.loads(value)
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass
    return {}


def normalise_status(value):
    status = str(value or "").strip().lower()
    if status in ("pending", "approved", "denied"):
        return status
    return "pending"


def pg_headers(service_key, prefer=None):
    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
    }
    if prefer:
        headers["Prefer"] = prefer
    return headers


def request_json(url, headers, method="GET", payload=None):
    data = None if payload is None else json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            body = response.read().decode("utf-8")
            return json.loads(body) if body.strip() else []
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"Supabase request failed ({exc.code}): {detail[:300]}") from None


def load_source(path):
    if not os.path.isfile(path):
        raise RuntimeError(f"Source database not found: {path}")
    connection = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    connection.row_factory = sqlite3.Row
    try:
        rows = connection.execute("SELECT * FROM applications_whitelist ORDER BY id").fetchall()
        return [dict(row) for row in rows]
    finally:
        connection.close()


def build_row(form_id, source):
    created_at = iso_timestamp(source.get("createdAt"))
    if created_at is None:
        created_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return {
        "form_id": form_id,
        "discord_id": str(source.get("discordId") or "").strip(),
        "username": str(source.get("username") or "").strip() or str(source.get("discordId") or "").strip(),
        "answers": parse_answers(source.get("formData")),
        "scores": {},
        "status": normalise_status(source.get("status")),
        "total_score": None,
        "reviewer_id": source.get("reviewerId") or None,
        "reviewer_name": source.get("reviewerName") or None,
        "review_note": source.get("reviewNote") or None,
        "created_at": created_at,
        "reviewed_at": iso_timestamp(source.get("reviewedAt")),
    }


def main():
    parser = argparse.ArgumentParser(description="Import historical whitelist applications")
    parser.add_argument("--dry-run", action="store_true", help="Print counts without writing")
    args = parser.parse_args()

    supabase_url = (os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL") or "").strip().rstrip("/")
    service_key = (os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or "").strip()
    if not supabase_url or not service_key:
        print("Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) or SUPABASE_SERVICE_ROLE_KEY", file=sys.stderr)
        return 1

    source_db = os.environ.get("SOURCE_DB") or DEFAULT_SOURCE_DB
    form_slug = os.environ.get("FORM_SLUG") or DEFAULT_FORM_SLUG
    headers = pg_headers(service_key)

    try:
        source_rows = load_source(source_db)
        forms = request_json(
            f"{supabase_url}/rest/v1/application_forms?slug=eq.{urllib.parse.quote(form_slug)}&select=id",
            headers,
        )
        if not forms:
            raise RuntimeError(f"Form not found: {form_slug}")
        form_id = forms[0]["id"]

        existing = request_json(
            f"{supabase_url}/rest/v1/application_submissions?form_id=eq.{urllib.parse.quote(form_id)}&select=form_id,discord_id,created_at",
            headers,
        )
    except Exception as exc:
        print(f"Import failed: {exc}", file=sys.stderr)
        return 1

    existing_keys = {
        (row.get("form_id"), str(row.get("discord_id")), iso_timestamp(row.get("created_at")))
        for row in existing
    }

    to_insert = []
    seen = set()
    for source in source_rows:
        row = build_row(form_id, source)
        if not row["discord_id"]:
            continue
        key = (row["form_id"], row["discord_id"], row["created_at"])
        if key in existing_keys or key in seen:
            continue
        seen.add(key)
        to_insert.append(row)

    if args.dry_run:
        print(f"source={len(source_rows)} target={len(existing)} would_insert={len(to_insert)}")
        return 0

    insert_headers = pg_headers(service_key, prefer="return=minimal")
    inserted = 0
    for start in range(0, len(to_insert), BATCH_SIZE):
        batch = to_insert[start : start + BATCH_SIZE]
        request_json(
            f"{supabase_url}/rest/v1/application_submissions",
            insert_headers,
            method="POST",
            payload=batch,
        )
        inserted += len(batch)

    print(f"inserted={inserted} skipped={len(source_rows) - inserted}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
