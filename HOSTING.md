# Phoenix RP — Self-Hosting Guide

This guide explains how to run your own independent copy of the Phoenix RP application on a Linux VPS. It is not tied to the Phoenix RP community domain, its existing VPS, or its Cloudflare account. Use your own hostname (optional), Discord application, Supabase project, and server credentials.

## 1. What you need

### Recommended server

- Ubuntu 22.04/24.04 or Debian 12/13.
- 2 CPU cores and 4 GB RAM recommended for a comfortable production build.
- 20 GB or more free disk space, plus extra space for media and database backups.
- Root or sudo access.
- A public HTTPS hostname for Discord OAuth in production. You can use your own domain or a secure tunnel URL.
- A Supabase project (hosted or self-hosted).
- A Discord application. A Discord bot is optional.

The application uses Next.js 16, React 19, TypeScript, and Supabase. The included host installer installs Node.js 20 LTS when Node/npm are missing.

## 2. Prepare Supabase

1. Create a new Supabase project, or prepare your own self-hosted Supabase instance.
2. Open the SQL Editor for that project.
3. Run the repository file `supabase/schema.sql` to create the application tables, policies, and initial settings.
4. From the Supabase project settings, collect:
   - Project URL.
   - Public anon key.
   - Service-role key. Keep this private.
   - PostgreSQL connection string using the **Session pooler** where available.

Do not use another installation's keys or database URL. Each hosted copy should have its own database and credentials.

### Database connection for migrations

Production migrations use the PostgreSQL client and a private connection string stored outside the repository. On Ubuntu/Debian:

```bash
sudo apt-get update
sudo apt-get install -y postgresql-client
sudo install -d -m 700 /etc/phoenix-rp
sudo nano /etc/phoenix-rp/update.env
```

Add one line to the file, replacing the example with your own PostgreSQL Session Pooler URI:

```dotenv
PHOENIX_DATABASE_URL=postgresql://USER:PASSWORD@POOLER_HOST:PORT/DATABASE?sslmode=require
```

If your provider requires a different SSL mode, use the connection string it supplies. URL-encode special characters in the username or password.

Secure the file:

```bash
sudo chown root:root /etc/phoenix-rp/update.env
sudo chmod 600 /etc/phoenix-rp/update.env
```

Never commit this file or paste its contents into an issue or chat. The migration runner reads it automatically.

## 3. Create your Discord application

1. Open the Discord Developer Portal and create an application.
2. Open **OAuth2** and add this exact redirect URI, replacing the hostname with your own HTTPS address:

   `https://YOUR-HOSTNAME/api/auth/callback`

3. Copy the OAuth Client ID and Client Secret.
4. If you want live Discord server statistics or role lookup, create/configure a bot, invite it to your own Discord server with the required permissions, and keep its token private.
5. The bot is optional for basic site operation, but Discord OAuth is required for account sign-in and staff/application features.

Your OAuth redirect URI must exactly match `DISCORD_REDIRECT_URI` in the application environment.

## 4. Clone the repository

The supported production branch is `main`. The following commands assume you are working in a root shell. Start one with `sudo -i` if you are not already root.

```bash
sudo -i
mkdir -p /opt
git clone --branch main https://github.com/SEJED-DEV/Phoenix-Rp.git /opt/phoenix-rp
cd /opt/phoenix-rp
```

If you already cloned the repository, confirm that the checkout is on `main` before continuing:

```bash
git status --short
git branch --show-current
```

Do not run a deployment while the working tree contains uncommitted application changes.

## 5. Configure the application

Create the environment file:

```bash
cd /opt/phoenix-rp
cp .env.example .env.local
nano .env.local
```

Set the following values:

```dotenv
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_PRIVATE_SERVICE_ROLE_KEY

# Public address of this installation
NEXT_PUBLIC_SITE_URL=https://YOUR-HOSTNAME

# Discord OAuth
DISCORD_CLIENT_ID=YOUR_DISCORD_CLIENT_ID
DISCORD_CLIENT_SECRET=YOUR_DISCORD_CLIENT_SECRET
DISCORD_REDIRECT_URI=https://YOUR-HOSTNAME/api/auth/callback

# Required production secrets
SESSION_SECRET=GENERATE_A_LONG_RANDOM_SECRET
ENCRYPTION_KEY=GENERATE_A_SEPARATE_32_BYTE_KEY

# Optional browser push notifications
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:admin@YOUR-HOSTNAME

# Optional Discord bot integration
DISCORD_BOT_TOKEN=
DISCORD_GUILD_ID=
```

Generate two separate secrets. Do not reuse the same value for both:

```bash
openssl rand -base64 32
openssl rand -base64 32
```

Use the first output for `SESSION_SECRET` and the second for `ENCRYPTION_KEY`. The encryption key must remain stable after users or integrations have stored encrypted data. Do not rotate it casually; existing encrypted values may become unreadable.

Optional: generate VAPID keys if you want browser push notifications:

```bash
npx web-push generate-vapid-keys
```

Copy the public and private values into the matching environment variables. Keep the private key server-side.

Save `.env.local` and restrict access:

```bash
sudo chown root:root /opt/phoenix-rp/.env.local
sudo chmod 600 /opt/phoenix-rp/.env.local
```

Do not commit `.env.local`. The repository's `.gitignore` excludes it.

## 6. Install and build the application

The host installer creates the application systemd service and enables automatic GitHub deployments. It does not stop unrelated services. The default application directory is `/opt/phoenix-rp`; the default port is `3010`.

Before running the installer, confirm that:

- `.env.local` contains your real production values.
- `/etc/phoenix-rp/update.env` contains the private PostgreSQL connection URI.
- `postgresql-client` is installed.
- The selected port is not used by another application.

Then run:

```bash
cd /opt/phoenix-rp
APP_PORT=3010 bash scripts/setup-host.sh
```

The installer installs missing base dependencies, installs Node.js 20 LTS if necessary, fetches the `main` branch, installs npm dependencies, runs the production migration check and build, creates/enables `phoenix-rp.service`, checks the local HTTP response, and enables `phoenix-rp-auto-update.timer`.

If port 3010 is already occupied by another service, choose a free port:

```bash
APP_PORT=3011 bash scripts/setup-host.sh
```

The service template currently defaults to `/opt/phoenix-rp`. If you intentionally use a different application directory, update the service's working directory and the `PHOENIX_APP_DIR` used by the migration/update scripts consistently.

## 7. Publish the application

The Node.js server listens on the configured local port. Put a reverse proxy or secure tunnel in front of it; do not expose the Node port directly to the public internet unless you have deliberately configured firewall and TLS protections.

### Option A — Your own domain

1. Create a DNS record for a hostname you control.
2. Point it to your reverse proxy or tunnel.
3. Configure HTTPS/TLS.
4. Proxy requests to `http://127.0.0.1:3010` (or the port you selected).
5. Set `NEXT_PUBLIC_SITE_URL` and `DISCORD_REDIRECT_URI` to the final HTTPS hostname.
6. Update the Discord OAuth redirect URI to match exactly.

### Option B — Cloudflare Tunnel

If you use Cloudflare Tunnel, create a public hostname in your own Cloudflare account and route it to the local app service. A typical ingress rule is:

```yaml
ingress:
  - hostname: app.example.com
    service: http://127.0.0.1:3010
  - service: http_status:404
```

Use your own hostname and tunnel configuration. Do not copy another server's tunnel ID or credentials. Configure the DNS route using Cloudflare's dashboard or the `cloudflared` CLI, then restart only your own tunnel service.

### Option C — Local verification

Before configuring public DNS, verify the application directly on the VPS:

```bash
curl -sS -o /dev/null -w 'HTTP %{http_code}\n' http://127.0.0.1:3010/
systemctl status phoenix-rp.service --no-pager
```

A healthy home page should return HTTP 200.

## 8. Verify the Discord login flow

After the HTTPS hostname is live:

1. Open the site in a private browser window.
2. Select Login.
3. Complete Discord authorization.
4. Confirm that Discord redirects to `/api/auth/callback` on your hostname.
5. Confirm that the account menu displays your Discord identity.
6. Test Logout and sign in again.

If login fails, compare the browser's callback URL with `DISCORD_REDIRECT_URI` character-for-character. Check the Discord Developer Portal redirect list and the server logs. Never log OAuth secrets or session tokens.

## 9. Production operations

### Service status and logs

```bash
systemctl status phoenix-rp.service --no-pager
journalctl -u phoenix-rp.service -n 100 --no-pager
journalctl -u phoenix-rp.service -f
```

### Automatic deployments from GitHub main

The host installer enables a persistent systemd timer named `phoenix-rp-auto-update.timer`. It checks `origin/main` approximately every two minutes. When new commits are available, it automatically runs the guarded production updater:

1. Verify the production checkout is on `main` and can fast-forward safely.
2. Preserve approved server-only media and binary assets; stop if unpublished application changes or local-only commits are detected.
3. Install dependencies and apply pending SQL migrations using the protected `/etc/phoenix-rp/update.env` connection.
4. Build the production application, restart only `phoenix-rp.service`, and verify local HTTP health.
5. Attempt to restore the previous application commit if the build or health check fails.

No SSH session, manual `git pull`, build command, or Update Center button is needed for routine releases. Publishing an approved commit to GitHub `main` is the deployment trigger. The owner Update Center reports whether the timer is active and displays the current release/deployment status.

Check the automatic updater:

```bash
systemctl status phoenix-rp-auto-update.timer --no-pager
systemctl list-timers phoenix-rp-auto-update.timer --no-pager
journalctl -u phoenix-rp-auto-update.service -n 100 --no-pager
tail -n 100 /var/log/phoenix-rp/auto-update.log
```

To install the timer separately on an already configured host, run once as root:

```bash
cd /opt/phoenix-rp
bash scripts/install-auto-update.sh
```

The timer uses a shared non-blocking lock with the owner-triggered updater to prevent concurrent deployments. It does not restart Supabase, the Discord bot, Cloudflare Tunnel, or unrelated services. Keep the production checkout clean and publish code changes to `main`; the updater deliberately refuses to overwrite uncommitted application work.

### Deployment status page

The reference status-page helper is part of the production deployment setup, not a requirement for running the core application. If you want a separate public deployment progress page, configure an independent status service and route it through your own proxy/tunnel. Do not assume a status endpoint exists on a fresh installation.

## 10. Backups and security

- Back up your Supabase database regularly.
- Keep a protected backup of `.env.local` and `/etc/phoenix-rp/update.env`.
- Never commit secrets, OAuth credentials, bot tokens, database passwords, or encryption keys.
- Keep PostgreSQL and Supabase administration ports private.
- Expose HTTPS through a maintained reverse proxy or tunnel.
- Keep the operating system, Node.js, and dependencies patched.
- Do not delete application media or server-specific assets during updates.
- Test migrations and backups before applying risky schema changes.
- Restrict VPS access to trusted administrators and use SSH keys where possible.

## 11. Useful paths and commands

| Purpose | Location / command |
| --- | --- |
| Application checkout | `/opt/phoenix-rp` |
| Application environment | `/opt/phoenix-rp/.env.local` |
| Private migration connection | `/etc/phoenix-rp/update.env` |
| systemd service | `phoenix-rp.service` |
| Default application port | `3010` |
| SQL schema snapshot | `supabase/schema.sql` |
| Incremental migrations | `supabase/migrations/` |
| Host installer | `scripts/setup-host.sh` |
| Production updater | `scripts/update-production.sh` |\n| Automatic release checker | `scripts/auto-update-production.sh` |\n| Automatic update timer installer | `scripts/install-auto-update.sh` |\n| Automatic update timer | `phoenix-rp-auto-update.timer` |
| Check service | `systemctl status phoenix-rp.service` |
| View service logs | `journalctl -u phoenix-rp.service -f` |

For end-user instructions, see [docs/USER_GUIDE.md](docs/USER_GUIDE.md). For code contribution conventions, see [CONTRIBUTING.md](CONTRIBUTING.md).
