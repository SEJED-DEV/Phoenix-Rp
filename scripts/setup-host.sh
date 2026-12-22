#!/usr/bin/env bash
set -euo pipefail

# Phoenix RP - one-command host setup
# Usage:
#   curl -fsSL https://raw.githubusercontent.com/SEJED-DEV/Phoenix-Rp/main/scripts/setup-host.sh | bash
# Or:
#   bash scripts/setup-host.sh
#
# Safe defaults:
# - does NOT stop/disable existing services
# - picks APP_PORT (default 3010) and fails if busy (use another)
# - installs only missing dependencies

REPO_URL="${REPO_URL:-https://github.com/SEJED-DEV/Phoenix-Rp.git}"
APP_DIR="${APP_DIR:-/opt/phoenix-rp}"
APP_PORT="${APP_PORT:-3010}"
BRANCH="${BRANCH:-main}"
DOMAIN="${DOMAIN:-phoenixrp.online}"

echo "==> Phoenix RP setup"
echo "    repo: $REPO_URL"
echo "    dir:  $APP_DIR"
echo "    port: $APP_PORT"

if [ "$(id -u)" -ne 0 ]; then
  SUDO="sudo"
else
  SUDO=""
fi

need_cmd() { command -v "$1" >/dev/null 2>&1; }

install_base() {
  if need_cmd apt-get; then
    $SUDO apt-get update -y
    $SUDO apt-get install -y ca-certificates curl git
  fi
}

install_node() {
  if need_cmd node && need_cmd npm; then
    echo "==> Node already installed: $(node -v)"
    return
  fi
  echo "==> Installing Node.js 20 LTS..."
  if need_cmd apt-get; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | $SUDO bash -
    $SUDO apt-get install -y nodejs
  else
    echo "Install Node.js 20+ manually and re-run." >&2
    exit 1
  fi
}

install_docker() {
  if need_cmd docker; then
    echo "==> Docker already installed: $(docker --version)"
    return
  fi
  echo "==> Installing Docker (official convenience script)..."
  curl -fsSL https://get.docker.com | $SUDO sh
  if need_cmd systemctl; then
    $SUDO systemctl enable --now docker || true
  fi
}

port_busy() {
  local p="$1"
  if need_cmd ss; then
    ss -ltn | awk '{print $4}' | grep -E "[:.]${p}$" >/dev/null 2>&1
  elif need_cmd netstat; then
    netstat -ltn | awk '{print $4}' | grep -E "[:.]${p}$" >/dev/null 2>&1
  else
    return 1
  fi
}

check_port() {
  if ! port_busy "$APP_PORT"; then
    return
  fi
  # Re-running the installer: the port may be held by our own service.
  if need_cmd systemctl && $SUDO systemctl is-active --quiet phoenix-rp.service 2>/dev/null; then
    echo "==> Port $APP_PORT is used by phoenix-rp.service (reinstalling in place)"
    return
  fi
  echo "ERROR: Port $APP_PORT is already in use. Choose another: APP_PORT=3011 bash scripts/setup-host.sh" >&2
  exit 1
}

sync_code() {
  $SUDO mkdir -p "$(dirname "$APP_DIR")"
  if [ -d "$APP_DIR/.git" ]; then
    echo "==> Updating existing repo..."
    $SUDO git -C "$APP_DIR" fetch origin "$BRANCH"
    $SUDO git -C "$APP_DIR" checkout "$BRANCH"
    $SUDO git -C "$APP_DIR" pull --ff-only origin "$BRANCH"
  else
    echo "==> Cloning repo..."
    $SUDO git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
  fi
}

setup_env() {
  if [ ! -f "$APP_DIR/.env.local" ]; then
    echo "==> Creating .env.local from .env.example"
    $SUDO cp "$APP_DIR/.env.example" "$APP_DIR/.env.local"
    echo "    -> Edit $APP_DIR/.env.local with real Supabase values when ready."
  else
    echo "==> .env.local already exists (leaving as-is)"
  fi
}

build_app() {
  cd "$APP_DIR"
  echo "==> Installing dependencies..."
  # React 19 peer ranges are stricter than some transitive packages; the lockfile
  # was produced with --legacy-peer-deps.
  $SUDO npm install --legacy-peer-deps || $SUDO npm install
  echo "==> Building..."
  $SUDO npm run build
}

start_app_systemd() {
  if ! need_cmd systemctl; then
    echo "==> systemctl not found; start manually: cd $APP_DIR && PORT=$APP_PORT npm run start"
    return
  fi

  local svc="/etc/systemd/system/phoenix-rp.service"
  local npm_bin
  npm_bin="$(command -v npm || echo /usr/local/bin/npm)"
  echo "==> Writing systemd service $svc (port $APP_PORT, npm $npm_bin)"
  $SUDO tee "$svc" >/dev/null <<SERVICE
[Unit]
Description=Phoenix RP Next.js app
After=network.target

[Service]
Type=simple
WorkingDirectory=$APP_DIR
Environment=NODE_ENV=production
Environment=PORT=$APP_PORT
Environment=PHOENIX_APP_PORT=$APP_PORT
Environment=PATH=/usr/local/bin:/usr/bin:/bin
ExecStart=$npm_bin run start -- --port $APP_PORT
Restart=always
RestartSec=5
User=root

[Install]
WantedBy=multi-user.target
SERVICE

  $SUDO systemctl daemon-reload
  $SUDO systemctl enable --now phoenix-rp.service
  $SUDO systemctl restart phoenix-rp.service
  sleep 2
  $SUDO systemctl status phoenix-rp.service --no-pager -l || true
}

health_check() {
  local code=""
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    code="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$APP_PORT/" || true)"
    [ "$code" = "200" ] && break
    sleep 1
  done
  if [ "$code" = "200" ]; then
    echo "==> Health check OK (http://127.0.0.1:$APP_PORT -> 200)"
  else
    echo "!! Health check failed (last status: ${code:-none}). Check: journalctl -u phoenix-rp.service -n 50" >&2
  fi
}

main() {
  install_base
  install_node
  if [ "${INSTALL_DOCKER:-0}" = "1" ]; then
    install_docker
  fi
  check_port
  sync_code
  setup_env
  build_app
  start_app_systemd
  health_check
  if [[ -f "$APP_DIR/scripts/install-auto-update.sh" ]] && need_cmd systemctl; then
    echo "==> Enabling automatic GitHub main-branch deployments..."
    $SUDO env PHOENIX_APP_DIR="$APP_DIR" PHOENIX_APP_PORT="$APP_PORT" bash "$APP_DIR/scripts/install-auto-update.sh"
  fi
  echo ""
  echo "==> Done."
  echo "App should be running on: http://<server-ip>:$APP_PORT"
  echo "Logs: journalctl -u phoenix-rp.service -f"
  echo "Tunnel: add ingress -> http://127.0.0.1:$APP_PORT, then restart cloudflared."
  echo "Automatic updates: enabled by phoenix-rp-auto-update.timer (checks GitHub main approximately every two minutes)."
}

main "$@"
