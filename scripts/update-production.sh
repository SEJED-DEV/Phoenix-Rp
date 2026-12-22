#!/usr/bin/env bash
set -Eeuo pipefail
APP_DIR="${PHOENIX_APP_DIR:-/opt/phoenix-rp}"
SERVICE="${PHOENIX_SYSTEMD_SERVICE:-phoenix-rp.service}"
PORT="${PHOENIX_APP_PORT:-3010}"
STATE_DIR="/var/lib/phoenix-rp-updater"
STATE_FILE="$STATE_DIR/status.json"
LOG_DIR="/var/log/phoenix-rp"
PREVIOUS_SHA=""
mkdir -p "$STATE_DIR" "$LOG_DIR"
exec >>"$LOG_DIR/update.log" 2>&1
write_state(){ printf '{"state":"%s","message":"%s","updatedAt":"%s"}\n' "$1" "$2" "$(date -Is)" > "$STATE_FILE"; }
rollback_after_failure(){
  local code="$1"; trap - ERR
  if [[ -n "$PREVIOUS_SHA" ]]; then
    git -C "$APP_DIR" reset --hard "$PREVIOUS_SHA" || true
    (cd "$APP_DIR" && npm install --legacy-peer-deps && npm run build) || true
    systemctl restart "$SERVICE" || true
  fi
  write_state "failed" "Update failed. The previous version was restored where possible. Contact the team on Discord if the site is unavailable."
  exit "$code"
}
trap 'rollback_after_failure "$?"' ERR
write_state "running" "Checking the production checkout."
cd "$APP_DIR"
[[ -d .git ]] || { write_state "blocked" "Production folder is not a Git checkout."; exit 2; }
git fetch origin +refs/heads/main:refs/remotes/origin/main
[[ "$(git branch --show-current)" == "main" ]] || { write_state "blocked" "Production checkout is not on main. No files changed."; exit 3; }
# Keep production-only media and bundled tools out of Git without treating them as code changes.
# Unknown untracked files and all tracked modifications still block deployment.
is_server_asset() {
  case "$1" in
    bin/*|media-src/*|public/videos/hero.f140.m4a|public/videos/hero.f617.mp4|src/app/favicon.ico) return 0 ;;
    *) return 1 ;;
  esac
}
unpublished="$(git status --porcelain=v1 --untracked-files=all)"
while IFS= read -r entry; do
  [[ -z "$entry" ]] && continue
  code="${entry:0:2}"
  path="${entry:3}"
  if [[ "$code" == "??" ]] && is_server_asset "$path"; then
    continue
  fi
  write_state "blocked" "Unpublished code changes were detected. Production-only assets are preserved; review other working-tree changes before deploying."
  exit 4
done <<< "$unpublished"
PREVIOUS_SHA="$(git rev-parse HEAD)"
git merge-base --is-ancestor "$PREVIOUS_SHA" origin/main || { write_state "blocked" "Checkout cannot fast-forward to main."; exit 5; }
git merge --ff-only origin/main
write_state "running" "Installing dependencies and building the production application."
npm install --legacy-peer-deps
npm run build
write_state "running" "Build complete. Restarting Phoenix RP."
systemctl restart "$SERVICE"
healthy=0
for _ in $(seq 1 25); do
  code="$(curl -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:${PORT}/" || true)"
  if [[ "$code" == "200" ]]; then healthy=1; break; fi
  sleep 2
done
[[ "$healthy" == "1" ]] || false
trap - ERR
write_state "success" "Phoenix RP was updated, built, restarted, and passed its local health check."
