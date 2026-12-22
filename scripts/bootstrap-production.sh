#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${PHOENIX_APP_DIR:-/opt/phoenix-rp}"
SERVICE="${PHOENIX_SYSTEMD_SERVICE:-phoenix-rp.service}"
PORT="${PHOENIX_APP_PORT:-3010}"
STATE_DIR="/var/lib/phoenix-rp-updater"
STATE_FILE="$STATE_DIR/status.json"

write_state() {
  local state="$1" stage="$2" progress="$3" message="$4"
  printf '{"state":"%s","stage":"%s","progress":%s,"message":"%s","updatedAt":"%s"}\n' \
    "$state" "$stage" "$progress" "$message" "$(date -Is)" > "$STATE_FILE.tmp"
  mv "$STATE_FILE.tmp" "$STATE_FILE"
}
fail() {
  local code="$1"
  trap - ERR
  write_state "failed" "failed" 100 "Initial production setup failed. The previous application may still be running. Check /var/log/phoenix-rp/update.log and the service journal."
  exit "$code"
}
trap 'fail "$?"' ERR

cd "$APP_DIR"
[[ "$(git branch --show-current)" == "main" ]] || { echo "Production checkout must be on main."; exit 2; }

# Remove the old untracked favicon only after preserving a copy outside the app.
LEGACY_FAVICON="$APP_DIR/src/app/favicon.ico"
if [[ -f "$LEGACY_FAVICON" ]] && ! git -C "$APP_DIR" ls-files --error-unmatch "src/app/favicon.ico" >/dev/null 2>&1; then
  mkdir -p /root/phoenix-rp-assets-backup
  cp -n "$LEGACY_FAVICON" "/root/phoenix-rp-assets-backup/favicon.ico.$(date +%Y%m%d%H%M%S)"
  rm -f "$LEGACY_FAVICON"
fi
[[ -f "$APP_DIR/scripts/migrate-production.sh" ]] || { echo "Migration runner is missing."; exit 3; }
[[ -f "$APP_DIR/scripts/maintenance-proxy.mjs" ]] || { echo "Maintenance proxy is missing."; exit 4; }

install -d -m 755 "$STATE_DIR"
# Cache the currently configured icon before switching visitors to maintenance mode.
if curl -fsS --max-time 5 "http://127.0.0.1:$PORT/icon" -o "$STATE_DIR/site-logo"; then
  curl -fsSI --max-time 5 "http://127.0.0.1:$PORT/icon" | grep -i '^content-type:' | tail -n 1 | sed -E 's/^[^:]+:[[:space:]]*//; s/\r$//' > "$STATE_DIR/site-logo.type"
fi
printf 'Phoenix RP\n' > "$STATE_DIR/site-name.txt"

write_state "running" "preparing" 3 "Preparing the first Phoenix RP production rollout."
write_state "running" "installing" 20 "Installing production dependencies."
npm install --legacy-peer-deps
write_state "running" "migrating" 45 "Checking and applying pending database migrations."
bash "$APP_DIR/scripts/migrate-production.sh"
export PHOENIX_MIGRATIONS_ALREADY_RUN=1
write_state "running" "building" 65 "Building the Phoenix RP production application."
npm run build
write_state "running" "restarting" 82 "Restarting the Phoenix RP application."
systemctl restart "$SERVICE"
write_state "running" "health" 92 "Checking the restarted Phoenix RP application."
healthy=0
for _ in $(seq 1 30); do
  code="$(curl -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/" || true)"
  if [[ "$code" == "200" ]]; then healthy=1; break; fi
  sleep 2
done
[[ "$healthy" == "1" ]]
# Refresh the maintenance logo from the newly built app's dynamic uploaded-logo route.
if curl -fsS --max-time 5 "http://127.0.0.1:$PORT/icon" -o "$STATE_DIR/site-logo"; then
  curl -fsSI --max-time 5 "http://127.0.0.1:$PORT/icon" | grep -i '^content-type:' | tail -n 1 | sed -E 's/^[^:]+:[[:space:]]*//; s/\r$//' > "$STATE_DIR/site-logo.type"
fi
if [[ -f "$APP_DIR/scripts/install-auto-update.sh" ]]; then
  PHOENIX_APP_DIR="$APP_DIR" PHOENIX_APP_PORT="$PORT" bash "$APP_DIR/scripts/install-auto-update.sh"
fi
trap - ERR
write_state "success" "complete" 100 "Phoenix RP is updated, the database is migrated, the application passed its local health check, and automatic GitHub deployments are enabled."
echo "Phoenix RP production bootstrap completed successfully."
