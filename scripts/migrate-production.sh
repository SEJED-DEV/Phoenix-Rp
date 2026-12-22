#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${PHOENIX_APP_DIR:-/opt/phoenix-rp}"
MIGRATIONS_DIR="$APP_DIR/supabase/migrations"
ENV_FILE="${PHOENIX_UPDATE_ENV_FILE:-/etc/phoenix-rp/update.env}"

# The database URL is stored in a root-only EnvironmentFile, never in Git.
if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

if [[ -z "${PHOENIX_DATABASE_URL:-}" ]]; then
  echo "Database migrations are not configured. Set PHOENIX_DATABASE_URL in $ENV_FILE."
  exit 20
fi
if ! command -v psql >/dev/null 2>&1; then
  echo "PostgreSQL client (psql) is missing. Install postgresql-client on the production host."
  exit 21
fi
if [[ ! -d "$MIGRATIONS_DIR" ]]; then
  echo "Migration directory is missing: $MIGRATIONS_DIR"
  exit 22
fi
if ! command -v flock >/dev/null 2>&1; then
  echo "The flock utility is required to prevent concurrent database migrations."
  exit 24
fi
exec 9>/var/lock/phoenix-rp-migrations.lock
flock -n 9 || { echo "Another Phoenix RP database migration is already running."; exit 25; }

psql_run() { psql -X -v ON_ERROR_STOP=1 -q "$@" "$PHOENIX_DATABASE_URL"; }
psql_run -c "
  create table if not exists public.phoenix_schema_migrations (
    version text primary key,
    applied_at timestamptz not null default now()
  );
  alter table public.phoenix_schema_migrations enable row level security;
  revoke all on table public.phoenix_schema_migrations from public, anon, authenticated, service_role;
"

applied_count=$(psql_run -Atc "select count(*) from public.phoenix_schema_migrations;")
if [[ "$applied_count" == "0" ]]; then
  existing_app_schema=$(psql_run -Atc "select (to_regclass('public.application_forms') is not null and to_regclass('public.staff_roles') is not null)::text;")
  if [[ "$existing_app_schema" == "true" ]]; then
    # Existing Phoenix installations already received the historical migrations
    # manually. Baseline those known versions once instead of replaying old SQL
    # against live tables and policies. Newer migrations still run normally.
    for file in "$MIGRATIONS_DIR"/*.sql; do
      [[ -f "$file" ]] || continue
      version="$(basename "$file" .sql)"
      [[ "$version" =~ ^[0-9]{14}_[A-Za-z0-9_-]+$ ]] || { echo "Invalid migration filename: $file"; exit 23; }
      if [[ "$version" < "20261222000100_" ]]; then
        psql_run -c "insert into public.phoenix_schema_migrations(version) values ('$version') on conflict do nothing;"
      fi
    done
    echo "Detected an existing Phoenix database. Historical migrations were baselined; pending migrations will now be applied."
  fi
fi

found=0
for file in "$MIGRATIONS_DIR"/*.sql; do
  [[ -f "$file" ]] || continue
  version="$(basename "$file" .sql)"
  [[ "$version" =~ ^[0-9]{14}_[A-Za-z0-9_-]+$ ]] || { echo "Invalid migration filename: $file"; exit 23; }
  found=1
  already_applied=$(psql_run -Atc "select exists(select 1 from public.phoenix_schema_migrations where version = '$version')::text;")
  if [[ "$already_applied" == "true" ]]; then
    echo "Already applied: $version"
    continue
  fi

  echo "Applying database migration: $version"
  # Run each migration and its ledger entry in one transaction. A failed SQL
  # file is not marked as applied and stops the deployment before the build.
  {
    cat "$file"
    printf '\ninsert into public.phoenix_schema_migrations(version) values (\047%s\047);\n' "$version"
  } | psql -X -v ON_ERROR_STOP=1 -q --single-transaction "$PHOENIX_DATABASE_URL"
  echo "Applied: $version"
done

if [[ "$found" == "0" ]]; then
  echo "No SQL migrations were found. Nothing to apply."
fi

pending=$(psql_run -Atc "select count(*) from public.phoenix_schema_migrations;")
echo "Database migration check complete. Recorded migrations: $pending"
