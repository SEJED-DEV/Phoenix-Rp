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


## 1A. Machine sizing and hosting platform compatibility

### Machine requirements

The following sizing is for the Phoenix RP web application. Supabase storage/compute and media storage are separate unless you deliberately self-host them on the same machine.

| Profile | CPU | RAM | Disk | Intended use |
| --- | ---: | ---: | ---: | --- |
| Minimum / evaluation | 1 vCPU | 2 GB | 20 GB SSD | Small test installation; builds may need swap or temporary extra memory |
| Recommended production | 2 vCPU | 4 GB | 40 GB SSD | Normal production traffic, Next.js builds, staff tools, and scheduled Discord sync |
| App + self-hosted Supabase on one VPS | 4 vCPU | 8–16 GB | 80 GB+ SSD | Only when the same machine also runs PostgreSQL/Supabase, Docker, backups, and the app |

Use a 64-bit Linux image (Ubuntu 22.04/24.04 or Debian 12/13), a supported Node.js release compatible with the repository's Next.js version, npm, Git, and SSH/sudo access. Prefer SSD/NVMe storage. Leave additional disk capacity for database backups, uploaded media, logs, and deployment rollback files. The application is not intended to be hosted on a low-memory shared PHP-only hosting plan.

The minimum profile is for evaluation, not a performance guarantee. A production build can temporarily use more memory than the running application. If builds are killed by the operating system, upgrade RAM or build in CI and deploy a compatible artifact.

### Supported hosting platforms

Phoenix RP is a full-stack Next.js application, not a static website. It uses server-rendered pages, API route handlers, Discord OAuth, server-side secrets, Supabase access, and a scheduled Discord role-sync task. Choose a platform that can run a persistent Node.js server or container and provide secure environment variables.

| Platform | Compatibility | Notes |
| --- | --- | --- |
| Linux VPS / dedicated VM (Hetzner, DigitalOcean, Vultr, OVHcloud, AWS EC2, etc.) | **Best fit / full control** | Runs the documented Node.js + systemd + reverse-proxy setup. Required for the included systemd updater and daily sync timer without redesign. |
| Railway | Supported with deployment adjustments | Run the app as a long-lived Node.js service/container. Replace the VPS systemd timer/updater with Railway cron/jobs or a separate worker; verify request duration and persistent storage needs. |
| Render | Supported with deployment adjustments | Use a paid, always-on Node.js web service. Move the daily sync to a Render Cron Job or background worker. Do not use a sleeping free service for production authentication or scheduled work. |
| Fly.io | Supported with deployment adjustments | Run a Dockerized/Node.js app on a Fly Machine. Replace systemd-specific tasks with Fly Machines, scheduled workflows, or an external scheduler. |
| Vercel | Possible, but not a drop-in deployment for the complete feature set | Next.js hosting is supported, but the current full Discord directory scan can run for a long time and the included production updater/systemd timer are VPS-specific. Move scans into a background worker/queue and schedule them separately; check the function duration available on your plan before using it. |
| Netlify / Cloudflare Workers | Adapter-dependent; requires validation and likely changes | These use platform adapters/function runtimes rather than the current long-lived Node.js + systemd model. Test every API route, OAuth callback, Cache Components behavior, and background task before production use. |
| Static hosting (GitHub Pages, Cloudflare Pages static export, S3 website hosting) | **Not suitable for the full app** | Static export cannot run the app's server routes, OAuth callback, protected staff APIs, database operations, or scheduled sync. |

**Recommended deployment for this repository:** a Linux VPS with 2 vCPU, 4 GB RAM, and 40 GB SSD, plus a managed Supabase project. If you also run Supabase/PostgreSQL on that same VPS, use at least 4 vCPU, 8–16 GB RAM, and 80 GB SSD, and maintain off-machine backups.

The Next.js deployment model reference is [Next.js deployment documentation](https://nextjs.org/docs/app/getting-started/deploying). Platform references: [Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs), [Render](https://render.com/hosting/nextjs), and [Fly.io](https://fly.io/learn/nextjs-hosting/). Provider capabilities and plan limits can change; confirm current limits before choosing a plan.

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

Set the following values. `PHOENIX_OWNER_DISCORD_ID` is the Discord user ID of this installation owner. It is required for owner-only controls and must remain server-side; never expose it through a `NEXT_PUBLIC_` variable.

```dotenv
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_PRIVATE_SERVICE_ROLE_KEY

# Public address of this installation
NEXT_PUBLIC_SITE_URL=https://YOUR-HOSTNAME

# Owner account (server-side only)
PHOENIX_OWNER_DISCORD_ID=YOUR_OWNER_DISCORD_USER_ID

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

The host installer creates the application systemd service. Production deployments are owner-approved; the installer does not create an automatic deployment timer. It does not stop unrelated services. The default application directory is `/opt/phoenix-rp`; the default port is `3010`.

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

The installer installs missing base dependencies, installs Node.js 20 LTS if necessary, fetches the `main` branch, installs npm dependencies, runs the production migration check and build, creates/enables `phoenix-rp.service`, and checks the local HTTP response.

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

### Owner-approved production deployments

Pushing commits to GitHub `main` never deploys them automatically and never restarts the live application. The owner controls every production release from the owner-only **Staff → Update Center** page.

1. Open the Update Center and select **Check GitHub again** to inspect the latest `main` revision.
2. Review the incoming commit list, changed-file summary, and current production version.
3. When ready, select **Approve deployment & update production** and confirm the downtime warning.
4. Only after that explicit approval does the server queue the deployment.
5. Phoenix RP displays its maintenance screen while it installs dependencies, applies pending migrations, builds the release, restarts only `phoenix-rp.service`, and checks local HTTP health.
6. Follow the live stages at `/deployment-status/`. If the build or health check fails, the guarded updater attempts to restore the previous application revision.

The Update Center blocks deployment when it detects unpublished server changes or local-only commits. The updater uses a shared lock to prevent concurrent deployments. It does not restart Supabase, the Discord bot, Cloudflare Tunnel, or unrelated services.

**Approval is required for every release.** There is no scheduled deployment timer, unattended deploy, or automatic restart on GitHub push.

### Deployment status page



The reference status-page helper is part of the production deployment setup, not a requirement for running the core application. If you want a separate public deployment progress page, configure an independent status service and route it through your own proxy/tunnel. Do not assume a status endpoint exists on a fresh installation.

## 10. Backups and security

- Set `PHOENIX_OWNER_DISCORD_ID` before first production start. The owner is no longer seeded in source or SQL; the configured Discord account receives the locked Owner role on its next successful login. If this value is missing, owner-only controls remain unavailable. Keep it server-side and never prefix it with `NEXT_PUBLIC_`.
- Set `DISCORD_BOT_TOKEN` and `DISCORD_GUILD_ID` only when Discord bot features are enabled. Keep the bot token server-side. Configure the Discord and FiveM log allow-lists with `DISCORD_LOG_CHANNELS_JSON`; each entry needs a numeric Discord channel ID and a lowercase channel name. The same server-only configuration drives both the log navigation and API allow-list.
- Configure `VAPID_SUBJECT` explicitly when browser push is enabled; it must be a valid `mailto:` or HTTPS contact URI.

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
| Production updater | `scripts/update-production.sh` |
| Check service | `systemctl status phoenix-rp.service` |
| View service logs | `journalctl -u phoenix-rp.service -f` |

For end-user instructions, see [docs/USER_GUIDE.md](docs/USER_GUIDE.md). For code contribution conventions, see [CONTRIBUTING.md](CONTRIBUTING.md).
