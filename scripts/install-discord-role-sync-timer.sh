#!/usr/bin/env bash
set -Eeuo pipefail

MODE="${1:-prepare}"
APP_DIR="${PHOENIX_APP_DIR:-/opt/phoenix-rp}"
SERVICE="${PHOENIX_SYSTEMD_SERVICE:-phoenix-rp.service}"
PORT="${PHOENIX_APP_PORT:-3010}"
ENV_DIR="/etc/phoenix-rp"
ENV_FILE="$ENV_DIR/discord-role-sync.env"
DROPIN_DIR="/etc/systemd/system/$SERVICE.d"

install -d -m 700 "$ENV_DIR"
if [[ ! -s "$ENV_FILE" ]] || ! grep -q '^PHOENIX_DISCORD_SYNC_SECRET=[a-f0-9]\{64\}$' "$ENV_FILE"; then
  secret="$(openssl rand -hex 32)"
  printf 'PHOENIX_DISCORD_SYNC_SECRET=%s\n' "$secret" > "$ENV_FILE"
  chmod 600 "$ENV_FILE"
fi

install -d -m 755 "$DROPIN_DIR"
cat > "$DROPIN_DIR/discord-role-sync.conf" <<EOF
[Service]
EnvironmentFile=$ENV_FILE
EOF

cat > /etc/systemd/system/phoenix-rp-discord-role-sync.service <<EOF
[Unit]
Description=Phoenix RP global Discord role synchronisation
After=$SERVICE
Wants=$SERVICE

[Service]
Type=oneshot
EnvironmentFile=$ENV_FILE
TimeoutStartSec=3700
ExecStart=/bin/bash -lc 'curl --fail --silent --show-error --max-time 3600 -X PUT -H "Authorization: Bearer \$PHOENIX_DISCORD_SYNC_SECRET" "http://127.0.0.1:$PORT/api/internal/discord-role-sync"'
EOF

cat > /etc/systemd/system/phoenix-rp-discord-role-sync.timer <<'EOF'
[Unit]
Description=Run Phoenix RP Discord role synchronisation every 24 hours

[Timer]
OnBootSec=15min
OnUnitActiveSec=24h
Persistent=true
Unit=phoenix-rp-discord-role-sync.service

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
if [[ "$MODE" == "enable" ]]; then
  systemctl enable --now phoenix-rp-discord-role-sync.timer
elif [[ "$MODE" != "prepare" ]]; then
  echo "Usage: $0 [prepare|enable]" >&2
  exit 2
fi
