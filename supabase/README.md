# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Production automatic migrations

The Phoenix RP production updater applies new files in `supabase/migrations/` automatically, in filename order, before the Next.js production build. Owners can use **Staff → Updates → Update Phoenix RP**; they do not need to open the Supabase SQL editor for each release.

### One-time VPS setup

1. Install the PostgreSQL client:

   ```bash
   apt-get update
   apt-get install -y postgresql-client
   ```

2. In Supabase, open **Project → Connect → Session pooler** and copy the PostgreSQL connection URI. Use the database password (not the Supabase service-role API key).
3. Create a root-only updater environment file on the Phoenix RP VPS:

   ```bash
   install -d -m 700 /etc/phoenix-rp
   nano /etc/phoenix-rp/update.env
   ```

   Add one line, replacing it with the real Session pooler URI:

   ```dotenv
   PHOENIX_DATABASE_URL='postgresql://postgres.PROJECT_REF:PASSWORD@POOLER_HOST:5432/postgres?sslmode=require'
   ```

   Then lock down the file:

   ```bash
   chown root:root /etc/phoenix-rp/update.env
   chmod 600 /etc/phoenix-rp/update.env
   ```

The updater and production prebuild hook load this file through systemd / the migration runner and never store the database password in Git or the deployment status page. Keep the URI private and rotate the database password if it is exposed.

### How it works

- SQL files are discovered from `supabase/migrations/*.sql` and applied in lexical (timestamp) order.
- A production-only `prebuild` hook is also included. This makes the first rollout safe even when the VPS is still executing an older updater script: the migration check runs before Next.js builds. Local developer builds outside `/opt/phoenix-rp` do not connect to production.
- `public.phoenix_schema_migrations` records successful migrations.
- Each SQL file and its ledger record run in one PostgreSQL transaction. A failed migration stops the release before the application build/restart.
- Existing Phoenix production databases are detected by their application/staff tables. On the first run, known historical migrations through `20261221000003` are baselined so they are not replayed against live tables; newer migrations are applied. A fresh database runs the full migration history.
- Every production update checks the migration ledger and applies only pending SQL files. The PostgreSQL connection must therefore remain configured for production updates, even when a release contains no new migration file.
- Database migrations are forward-only. If a later build fails, the updater can roll the application code back, but it does not reverse a successful database migration. New migrations must therefore be additive and backward-compatible with the currently deployed application.

Do not edit an already-applied migration. Add a new timestamped SQL file for every schema change.

## Public maintenance screen during deployments

The production updater can keep visitors on a branded maintenance page instead of exposing a Next.js restart gap or a Cloudflare 502/1033 page. This uses a small reverse proxy on port `3012`; the independent deployment monitor remains on port `3011`.

### One-time VPS installation (after pulling a release containing the proxy)

Run as root:

```bash
bash /opt/phoenix-rp/scripts/install-maintenance-proxy.sh
```

Then edit `/root/.cloudflared/config.yml`. Keep the deployment-status rule first, and change only the general `next.phoenixrp.online` upstream from port `3010` to `3012`:

```yaml
ingress:
  - hostname: next.phoenixrp.online
    path: ^/deployment-status(/.*)?$
    service: http://127.0.0.1:3011
  - hostname: next.phoenixrp.online
    service: http://127.0.0.1:3012
  - hostname: phoenixrp.online
    service: http://127.0.0.1:3000
  - hostname: www.phoenixrp.online
    service: http://127.0.0.1:3000
  - service: http_status:404
```

Restart only the existing Cloudflare tunnel process:

```bash
pm2 restart tunnel --update-env
systemctl status phoenix-rp-maintenance-proxy.service --no-pager
curl -I http://127.0.0.1:3012/
```

The proxy serves the branded maintenance page while updater state is `queued` or `running`, and sends normal requests to the Next.js app otherwise. If the app is unexpectedly unreachable, it serves the maintenance page as a fallback. The updater API caches the currently uploaded site icon and site title before it marks the deployment as queued. The deployment-status URL remains independently routed to port `3011`.

The `phoenixrp.online` main website route is deliberately unchanged. Do not change the Supabase containers, main website upstream, bot, or tunnel credentials.

### First rollout of the maintenance screen

After the new files have been pulled into `/opt/phoenix-rp` and the tunnel has been pointed to port `3012`, run:

```bash
bash /opt/phoenix-rp/scripts/bootstrap-production.sh
```

This first-time command caches the current site icon, marks the deployment as running, installs dependencies, applies pending migrations, builds the app, restarts the app service, and verifies local HTTP health. Later releases are handled from the Staff Update Center.

### Creating a migration from Windows PowerShell

Run from the root of your local Phoenix RP clone:

```powershell
$stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddHHmmss")
$name = "${stamp}_describe_your_change.sql"
New-Item "supabase/migrations/$name" -ItemType File
notepad "supabase/migrations/$name"
```

Write the SQL, review it, then publish it:

```powershell
git add supabase/migrations/
git commit -m "Add database migration: describe your change"
git push origin main
```

The production owner then uses **Staff → Updates → Update Phoenix RP**. Do not also paste the same migration into the Supabase SQL editor. Use a new timestamped file for each schema change; never edit a migration after it has been applied.
