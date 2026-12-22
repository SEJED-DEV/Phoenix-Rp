#!/usr/bin/env bash
set -Eeuo pipefail
APP_DIR="${PHOENIX_APP_DIR:-/opt/phoenix-rp}"
SERVICE="${PHOENIX_SYSTEMD_SERVICE:-phoenix-rp.service}"
PORT="${PHOENIX_APP_PORT:-3010}"
APPROVED_SHA="${PHOENIX_APPROVED_SHA:-}"
STATE_DIR="/var/lib/phoenix-rp-updater"
STATE_FILE="$STATE_DIR/status.json"
LOG_DIR="/var/log/phoenix-rp"
PREVIOUS_SHA=""
# Keep updater output outside the application checkout and retain only the latest approved run.
mkdir -p "$STATE_DIR" "$LOG_DIR"
: > "$LOG_DIR/update.log"
exec >>"$LOG_DIR/update.log" 2>&1
write_state(){
  local state="$1" stage="$2" progress="$3" message="$4"
  local tmp="$STATE_FILE.tmp"
  printf '{"state":"%s","stage":"%s","progress":%s,"message":"%s","updatedAt":"%s"}\n' "$state" "$stage" "$progress" "$message" "$(date -Is)" > "$tmp"
  mv "$tmp" "$STATE_FILE"
}
rollback_after_failure(){
  local code="$1"; trap - ERR
  write_state "running" "rollback" 94 "A database migration, build, or health check failed. Attempting to restore the previous application version."
  if [[ -n "$PREVIOUS_SHA" ]]; then
    git -C "$APP_DIR" reset --hard "$PREVIOUS_SHA" || true
    (cd "$APP_DIR" && npm install --legacy-peer-deps && npm run build) || true
    systemctl restart "$SERVICE" || true
  fi
  write_state "failed" "failed" 100 "Update failed. The previous application version was restored where possible. Database changes that completed successfully remain applied. Contact Sejed.dev Support if the site remains unavailable."
  exit "$code"
}
trap 'rollback_after_failure "$?"' ERR
write_state "running" "preparing" 3 "Preparing the Phoenix RP production update."
write_state "running" "checking" 10 "Checking the production checkout and preserving server-only assets."
cd "$APP_DIR"
[[ -d .git ]] || { write_state "blocked" "checking" 100 "Production folder is not a Git checkout."; exit 2; }
git fetch origin +refs/heads/main:refs/remotes/origin/main
[[ "$(git branch --show-current)" == "main" ]] || { write_state "blocked" "checking" 100 "Production checkout is not on main. No files changed."; exit 3; }
[[ "$APPROVED_SHA" =~ ^[a-f0-9]{40}$ ]] || { write_state "blocked" "checking" 100 "A valid owner-approved release SHA was not supplied. No deployment was performed."; exit 6; }
git cat-file -e "$APPROVED_SHA^{commit}" || { write_state "blocked" "checking" 100 "The owner-approved release commit is unavailable locally. Refresh the Update Center and approve again."; exit 7; }
git merge-base --is-ancestor "$APPROVED_SHA" origin/main || { write_state "blocked" "checking" 100 "The owner-approved commit is no longer part of GitHub main. Review the current release and approve again."; exit 8; }

# A legacy untracked favicon.ico overrides Next.js' dynamic /icon route.
# Preserve it outside the checkout, then remove it so the uploaded site logo is used.
LEGACY_FAVICON="$APP_DIR/src/app/favicon.ico"
if [[ -f "$LEGACY_FAVICON" ]] && ! git -C "$APP_DIR" ls-files --error-unmatch "src/app/favicon.ico" >/dev/null 2>&1; then
  mkdir -p /root/phoenix-rp-assets-backup
  cp -n "$LEGACY_FAVICON" "/root/phoenix-rp-assets-backup/favicon.ico.$(date +%Y%m%d%H%M%S)"
  rm -f "$LEGACY_FAVICON"
fi
is_server_asset() {
  case "$1" in
    bin/*|media-src/*|public/videos/hero.f140.m4a|public/videos/hero.f617.mp4) return 0 ;;
    *) return 1 ;;
  esac
}
unpublished="$(git status --porcelain=v1 --untracked-files=all)"
while IFS= read -r entry; do
  [[ -z "$entry" ]] && continue
  code="${entry:0:2}"
  path="${entry:3}"
  if [[ "$code" == "??" ]] && is_server_asset "$path"; then continue; fi
  write_state "blocked" "checking" 100 "Unpublished code changes were detected. Production-only assets are preserved; review other working-tree changes before deploying."
  exit 4
done <<< "$unpublished"
PREVIOUS_SHA="$(git rev-parse HEAD)"
git merge-base --is-ancestor "$PREVIOUS_SHA" "$APPROVED_SHA" || { write_state "blocked" "checking" 100 "The approved release cannot fast-forward the production checkout."; exit 5; }
write_state "running" "pulling" 22 "Installing the exact release commit reviewed and approved by the owner."
git merge --ff-only "$APPROVED_SHA"
write_state "running" "installing" 38 "Installing production dependencies."
npm install --legacy-peer-deps
write_state "running" "migrating" 53 "Checking and applying any pending database migrations before building Phoenix RP."
[[ -f "$APP_DIR/scripts/migrate-production.sh" ]] || { echo "The production database migration runner is missing."; exit 24; }
bash "$APP_DIR/scripts/migrate-production.sh"
export PHOENIX_MIGRATIONS_ALREADY_RUN=1
write_state "running" "building" 66 "Database is ready. Building the Phoenix RP production application."
npm run build
bash "$APP_DIR/scripts/install-discord-role-sync-timer.sh" prepare
write_state "running" "restarting" 82 "Build complete. Restarting the Phoenix RP service."
systemctl restart "$SERVICE"
write_state "running" "health" 92 "Waiting for Phoenix RP to pass its production health check."
healthy=0
for _ in $(seq 1 25); do
  code="$(curl -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:${PORT}/" || true)"
  if [[ "$code" == "200" ]]; then healthy=1; break; fi
  sleep 2
done
[[ "$healthy" == "1" ]] || false
bash "$APP_DIR/scripts/install-discord-role-sync-timer.sh" enable
trap - ERR
write_state "success" "complete" 100 "Phoenix RP was updated, built, restarted, and passed its local health check."
