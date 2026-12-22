#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${PHOENIX_APP_DIR:-/opt/phoenix-rp}"
APP_PORT="${PHOENIX_APP_PORT:-3010}"
NODE_USER="${PHOENIX_UPDATE_USER:-root}"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run this installer as root (sudo bash scripts/install-auto-update.sh)."
  exit 1
fi
if ! command -v systemctl >/dev/null 2>&1 || ! command -v flock >/dev/null 2>&1; then
  echo "systemd and util-linux flock are required."
  exit 2
fi
if [[ ! -d "$APP_DIR/.git" || ! -f "$APP_DIR/scripts/auto-update-production.sh" || ! -f "$APP_DIR/scripts/update-production.sh" ]]; then
  echo "Phoenix RP checkout or automatic update scripts are missing from $APP_DIR."
  exit 3
fi
if [[ "$(git -C "$APP_DIR" branch --show-current)" != "main" ]]; then
  echo "The production checkout must be on main."
  exit 4
fi

install -d -m 755 /var/log/phoenix-rp /var/lib/phoenix-rp-updater
cat > /etc/systemd/system/phoenix-rp-auto-update.service <<UNIT
[Unit]
Description=Check GitHub main and automatically deploy Phoenix RP releases
Wants=network-online.target
After=network-online.target

[Service]
Type=oneshot
User=$NODE_USER
WorkingDirectory=$APP_DIR
Environment=PHOENIX_APP_DIR=$APP_DIR
Environment=PHOENIX_APP_PORT=$APP_PORT
ExecStart=/usr/bin/flock -n /var/lock/phoenix-rp-update.lock /usr/bin/env bash $APP_DIR/scripts/auto-update-production.sh
Nice=10
IOSchedulingClass=best-effort
IOSchedulingPriority=7
UNIT

cat > /etc/systemd/system/phoenix-rp-auto-update.timer <<'UNIT'
[Unit]
Description=Check for Phoenix RP releases on GitHub main every two minutes

[Timer]
OnBootSec=2min
OnUnitActiveSec=2min
RandomizedDelaySec=15s
AccuracySec=20s
Persistent=true
Unit=phoenix-rp-auto-update.service

[Install]
WantedBy=timers.target
UNIT

systemctl daemon-reload
systemctl enable --now phoenix-rp-auto-update.timer

echo
echo "Phoenix RP automatic updates are enabled."
echo "The server checks origin/main approximately every two minutes."
echo "New releases deploy automatically through the existing guarded updater."
echo
systemctl --no-pager --full status phoenix-rp-auto-update.timer
