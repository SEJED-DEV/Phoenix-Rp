#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${PHOENIX_APP_DIR:-/opt/phoenix-rp}"
NODE_BIN="$(command -v node || true)"
if [[ -z "$NODE_BIN" ]]; then
  echo "Node.js is required for the Phoenix maintenance proxy."
  exit 1
fi
install -d -m 755 /var/lib/phoenix-rp-updater

for file in "$APP_DIR/scripts/maintenance-proxy.mjs" "$APP_DIR/scripts/maintenance-screen.html"; do
  [[ -f "$file" ]] || { echo "Missing required file: $file"; exit 2; }
done

cat > /etc/systemd/system/phoenix-rp-maintenance-proxy.service <<EOF
[Unit]
Description=Phoenix RP maintenance and deployment reverse proxy
After=network.target
Wants=network.target

[Service]
Type=simple
User=root
WorkingDirectory=$APP_DIR
Environment=PHOENIX_APP_DIR=$APP_DIR
Environment=PHOENIX_APP_HOST=127.0.0.1
Environment=PHOENIX_APP_PORT=3010
Environment=PHOENIX_MAINTENANCE_PROXY_PORT=3012
ExecStart=$NODE_BIN $APP_DIR/scripts/maintenance-proxy.mjs
Restart=always
RestartSec=2
NoNewPrivileges=true
PrivateTmp=true
ProtectHome=true
ProtectSystem=full
ReadOnlyPaths=$APP_DIR
ReadWritePaths=/var/lib/phoenix-rp-updater

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now phoenix-rp-maintenance-proxy.service
systemctl --no-pager --full status phoenix-rp-maintenance-proxy.service
