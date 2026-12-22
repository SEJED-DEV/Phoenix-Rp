#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${PHOENIX_APP_DIR:-/opt/phoenix-rp}"
STATE_DIR="/var/lib/phoenix-rp-updater"
LOG_DIR="/var/log/phoenix-rp"
LOG_FILE="$LOG_DIR/auto-update.log"
ATTEMPT_FILE="/var/lib/phoenix-rp-updater/last-auto-attempt"

mkdir -p "$LOG_DIR"
exec >>"$LOG_FILE" 2>&1

log() { printf '[%s] %s\n' "$(date -Is)" "$*"; }
blocked_asset() {
  case "$1" in
    bin/*|media-src/*|public/videos/hero.f140.m4a|public/videos/hero.f617.mp4|src/app/favicon.ico) return 0 ;;
    *) return 1 ;;
  esac
}

cd "$APP_DIR"
if [[ ! -d .git ]]; then log "Skipped: $APP_DIR is not a Git checkout."; exit 0; fi
if [[ "$(git branch --show-current)" != "main" ]]; then
  log "Skipped: production checkout is not on main."
  exit 0
fi

# The systemd service holds the shared flock for the full check and deployment.
# The lock, not the persisted status JSON, is authoritative after crashes/reboots.

log "Checking origin/main for a new Phoenix RP release."
git fetch --quiet origin +refs/heads/main:refs/remotes/origin/main

dirty="$(git status --porcelain=v1 --untracked-files=all)"
if [[ -n "$dirty" ]]; then
  while IFS= read -r entry; do
    [[ -z "$entry" ]] && continue
    code="${entry:0:2}"
    path="${entry:3}"
    if [[ "$code" == "??" ]] && blocked_asset "$path"; then continue; fi
    log "Skipped: unpublished production change requires review: $path"
    exit 0
  done <<< "$dirty"
fi

ahead="$(git rev-list --count origin/main..HEAD)"
if [[ "$ahead" -gt 0 ]]; then
  log "Skipped: production contains $ahead local-only commit(s); refusing to overwrite them."
  exit 0
fi

if ! git merge-base --is-ancestor HEAD origin/main; then
  log "Skipped: origin/main cannot be fast-forwarded safely."
  exit 0
fi

behind="$(git rev-list --count HEAD..origin/main)"
if [[ "$behind" -eq 0 ]]; then
  log "Already up to date."
  exit 0
fi

target_sha="$(git rev-parse origin/main)"
now="$(date +%s)"
if [[ -f "$ATTEMPT_FILE" ]]; then
  read -r previous_sha previous_time < "$ATTEMPT_FILE" || true
  if [[ "${previous_sha:-}" == "$target_sha" && "${previous_time:-0}" =~ ^[0-9]+$ ]] && (( now - previous_time < 900 )); then
    log "Skipped: this exact release was already attempted recently. It will be retried after the 15-minute cooldown if no newer commit is published."
    exit 0
  fi
fi

printf '%s %s\n' "$target_sha" "$now" > "$ATTEMPT_FILE.tmp"
mv "$ATTEMPT_FILE.tmp" "$ATTEMPT_FILE"
log "Found $behind new commit(s) at $target_sha. Preparing the matching production updater from that exact main revision."
UPDATER_SCRIPT="$(mktemp "$STATE_DIR/update-production.XXXXXX.sh")"
if ! git show "$target_sha:scripts/update-production.sh" > "$UPDATER_SCRIPT"; then
  rm -f "$UPDATER_SCRIPT"
  log "Failed: the target release does not contain scripts/update-production.sh."
  exit 1
fi
chmod 700 "$UPDATER_SCRIPT"
if bash "$UPDATER_SCRIPT"; then
  rm -f "$UPDATER_SCRIPT"
  log "Automatic deployment completed."
else
  result="$?"
  rm -f "$UPDATER_SCRIPT"
  log "Automatic deployment failed with exit code $result."
  exit "$result"
fi
