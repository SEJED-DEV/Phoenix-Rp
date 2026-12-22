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
- Releases with no new migration files skip the database step and do not require a database connection.
- Database migrations are forward-only. If a later build fails, the updater can roll the application code back, but it does not reverse a successful database migration. New migrations must therefore be additive and backward-compatible with the currently deployed application.

Do not edit an already-applied migration. Add a new timestamped SQL file for every schema change.
