#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${PHOENIX_APP_DIR:-/opt/phoenix-rp}"

# Local developer builds should never connect to the production database.
if [[ "$PWD" != "$APP_DIR" ]]; then
  exit 0
fi

# The current updater runs migrations explicitly and publishes a dedicated
# progress stage. Avoid running the same migration check twice in that case.
if [[ "${PHOENIX_MIGRATIONS_ALREADY_RUN:-}" == "1" ]]; then
  exit 0
fi

bash "$APP_DIR/scripts/migrate-production.sh"
