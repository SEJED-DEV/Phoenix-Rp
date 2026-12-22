# Tunisian Phoenix RP — Developer Guide

This guide is for developers and operators maintaining the website.

## Stack

- Next.js 16 (App Router, `src/`, Turbopack)
- React 19 + TypeScript
- Supabase (`@supabase/supabase-js`, `@supabase/ssr`) for theme preferences and public site settings
- Vitest + Testing Library for tests
- CSS custom properties for 4 themes (`phoenix`, `light`, `dark`, `system`)

## Project structure

```text
src/app/                 # routes (/, /docs, /changelog, /privacy, /terms, /api/theme, /icon.tsx, not-found)
src/components/          # UI components (header/footer/theme/docs/hero/404)
src/lib/theme.ts         # theme constants/types
src/lib/supabase/        # env guard + supabase clients (server/browser/middleware)
src/lib/site.ts          # server-side site settings reader
src/lib/site-config.ts   # site config types + fallback values
src/components/SiteConfigProvider.tsx # client site config context
src/lib/shake404/        # vendored shake-404 engine (MIT, SShehan716)
supabase/schema.sql      # DB schema (theme_preferences + site_settings)
supabase/migrations/     # incremental site_settings + content migrations
supabase/migrations/     # local supabase migrations
scripts/setup-host.sh    # one-command host setup (Linux server)
public/                  # static assets (public/videos/hero-loop.mp4 + hero-poster.jpg)
docs/                    # markdown docs (this guide + user guide)
```

The hero video is a derived 12.4s silent loop (`public/videos/hero-loop.mp4`) with a poster (`public/images/hero-poster.jpg`). The full community trailer (138s, 55 MB) is not committed; keep it outside the repo (e.g. `media-src/hero-full.mp4`) and regenerate the loop with ffmpeg if the source changes.

## Interface layer

- `src/components/SiteHeader.tsx` — sticky floating pill (`.header-pill` inside `.site-header`). The header is `pointer-events: none`, the pill re-enables pointer events. Section anchors use `scroll-margin-top` to clear the bar.
- `src/components/ThemeSwitcher.tsx` — disclosure trigger (`aria-haspopup="menu"`, `aria-expanded`) + `role="radiogroup"` popover of `role="radio"` items (`aria-checked`). Closes on outside pointerdown, `Escape`, and selection.
- `src/components/HeroVideo.tsx` — muted inline loop with manual opacity fades at the loop boundary; poster + gradient cover first paint and blocked autoplay.
- `src/components/ContextMenu.tsx` — mounted once in `src/app/layout.tsx`. On `(pointer: fine)` it replaces `contextmenu` with a `role="menu"` (arrow-key roving focus, `Escape`, outside pointerdown, scroll/resize close). Inputs, textareas, selects, `[contenteditable='true']`, and `[data-native-menu]` keep the native menu; coarse pointers are ignored.
- `src/app/page.module.css` — about section uses `::before` with `/images/banner.webp` at `blur(80px)` and `::after` as a theme-aware gradient veil.
- `src/app/globals.css` — themed scrollbar (`scrollbar-color` for Firefox, `::-webkit-scrollbar-*` for Chromium/Safari) and the context menu / theme dropdown styles.

## Local development

```bash
npm install
copy .env.example .env.local   # Windows
# fill NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

App runs on http://localhost:3000.

## Staff workspace refresh and application review safeguards

The shared staff shell in `src/components/StaffWorkspace.tsx` calls `router.refresh()` every 20 seconds while the tab is visible, and again when the window regains focus or the document becomes visible. This refreshes the active Server Component route without a full browser reload, so overview metrics, submissions, member lists, settings, and other server-rendered staff data are refreshed automatically. The sidebar's small counters and the notification bell also poll their own endpoints. The refresh interval is intentionally modest to avoid hammering Supabase or Discord APIs.

Application review is enforced in both the UI and the server endpoint:

- `PATCH /api/staff/applications/submissions/[id]` rejects any reviewer whose Discord ID matches the applicant's ID. This applies even to the locked Owner.
- The server calculates the score from the form's current rubric fields and submitted per-field scores; it does not trust a client-supplied total. An approval requires at least 70 points.
- If the applicant currently has staff panel access, approval additionally requires the locked Owner or a reviewer with an Admin-named role and every permission in `ALL_PERMISSIONS`. This check is performed server-side using current role assignments.
- The review UI disables approval below 70/100, prevents self-review actions, and explains the staff-applicant restriction. These client checks are usability only; the API remains authoritative.
- A failed authorization or score check returns an explicit 4xx error and does not update the submission, send notifications, or send a Discord DM.

When adding application decisions, preserve these checks in the API route. Never rely only on disabled buttons or client-side score calculations.

## Discord role and member directory synchronization

The Discord directory is maintained by `src/lib/discord-role-sync.ts`. It imports supported guild roles, maps Discord role IDs to Phoenix site roles, scans member pages sequentially, stores member snapshots, and reconciles automatic Phoenix role assignments without deleting manually assigned roles.

- Owners can trigger a full scan from **Staff → Settings → Manage Site Roles**.
- The internal `PUT /api/internal/discord-role-sync` endpoint is protected by the server-only `PHOENIX_DISCORD_SYNC_SECRET` and is called by the installed daily scheduler.
- The database lease in `discord_role_sync_state` is the global lock. Manual member scans and role sync share the lock so different staff users cannot launch overlapping scans.
- The scheduler checks for a completed scan within the previous 24 hours. A manual owner scan can force a new scan, but cannot bypass an active lock.
- Discord API requests must use the shared retry/rate-limit handling. Do not replace paginated scans with unbounded parallel requests.
- `discord_role_sync_exclusions` records imported roles that an administrator deliberately deleted, preventing the daily importer from recreating them until the owner imports all roles again.
- Member role events are append-only history. A restoration is recorded as a new event; it must not rewrite old events. Discord audit-log actor/reason fields may be shown only when the bot can verify them.
- A departed member loses automatic Discord-derived site roles, while manually assigned Phoenix roles remain intact.

Migration `20261222000600_discord_member_directory` creates the member directory and event history. Migration `20261222000700_discord_role_sync_scheduler` creates the global lease and import exclusions. Apply both before using the sync feature. The production updater applies pending migrations before building the app.

The daily task installer is `scripts/install-discord-role-sync-timer.sh`. It installs a **data synchronization timer only**; it is not an application deployment timer. GitHub pushes must never automatically deploy or restart production. Every application release still requires explicit owner approval in the Update Center.

## Quality checks

```bash
npm run lint
npx tsc --noEmit
npm run test
npm run build
```

## Environment variables

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

If missing/placeholder, the app still runs. Theme persistence falls back to cookie/localStorage; DB sync is skipped.

## Supabase (local, optional)

Requires Docker.

```bash
npx supabase start
npx supabase status
```

Then copy local API URL + anon key into `.env.local`. Migrations in `supabase/migrations/` are applied by local Supabase.

## Supabase (hosted)

1. Create a Supabase project.
2. Put project URL + anon key in `.env.local`.
3. Run `supabase/schema.sql` (or apply migration) in Supabase SQL editor. For an existing project, also apply the `service_role` grants migration so server-side owner settings and audit writes can access app tables.
4. Apply incremental migrations in `supabase/migrations/` in chronological order. The 2026-12-21 set adds `site_settings.updated_at`, `staff_roles.sort_order`, `application_forms` + `application_submissions` (seeded with the exact 12-field whitelist form), and `applications.manage` grants for Owner/Whitelister/Head Whitelister. Both tables have RLS enabled with service_role-only grants; the public routes never use the anon key.

### One-time historical whitelist import

On the server with `SUPABASE_URL` (or `NEXT_PUBLIC_SUPABASE_URL`) and `SUPABASE_SERVICE_ROLE_KEY` exported:

```bash
python3 scripts/import-whitelist-applications.py --dry-run   # expect source=19 would_insert=19
python3 scripts/import-whitelist-applications.py             # idempotent on (form_id, discord_id, created_at)
```

Optional `SOURCE_DB` (default `/var/www/phoenix-site/data/tickets.db`) and `FORM_SLUG` (default `whitelist`) override the source. Never log tokens, keys, or full answer bodies.

## Site settings

`getSiteConfig()` reads the single `site_settings` row on the server and passes it to client components through `SiteConfigProvider`. The row holds identity/links/media, canonical `site_url`, metadata title/description/keywords, spec values, footer year, shared `ui_labels` JSONB, and every landing-page heading/caption/CTA. `paths` and `steps` are JSONB arrays of `{ "title": "...", "description": "..." }`; `{site}` and `{short}` placeholders are resolved by `formatSiteText()`. Optional bot fields render only when set. The favicon is generated by `src/app/icon.tsx` and resolves relative logo paths against `site_url`. Run `supabase/schema.sql` for a fresh project or the migrations in `supabase/migrations/` for an existing one.

## Theme system

- Themes: `phoenix` (default), `light`, `dark`, `system`.
- Server reads cookie `phoenix-theme` in `src/app/layout.tsx` to set `<html data-theme>`.
- `ThemeProvider` syncs with `/api/theme` and persists choice to DB (when configured) + localStorage/cookie.
- `/api/theme` stores preference in `public.theme_preferences` keyed by random `visitor_id`.

## Hosting (simple, one command)

On a fresh Linux machine (Ubuntu/Debian) with SSH access:

```bash
curl -fsSL https://raw.githubusercontent.com/SEJED-DEV/Phoenix-Rp/main/scripts/setup-host.sh | bash
```

Or clone and run:

```bash
git clone https://github.com/SEJED-DEV/Phoenix-Rp.git /opt/phoenix-rp
cd /opt/phoenix-rp
APP_PORT=3010 bash scripts/setup-host.sh
```

What the script does (safe/additive):
- installs missing dependencies (git/curl, Node 20) only if missing; add `INSTALL_DOCKER=1` to also install Docker
- clones/updates repo (does not touch other services)
- creates `.env.local` from example if missing (does not overwrite)
- runs `npm install --legacy-peer-deps` + `npm run build`
- creates/enables a systemd service `phoenix-rp` on `APP_PORT` (default 3010)
- runs a health check against `http://127.0.0.1:$APP_PORT/`

It fails if the chosen port is busy, unless the port belongs to an already-running `phoenix-rp.service` (re-install in place). Pick another port with `APP_PORT=...`. Never stop unrelated services to free a port.

Manual start (without systemd):

```bash
cd /opt/phoenix-rp
npm install --legacy-peer-deps
npm run build
PORT=3010 npm run start -- --port 3010
```

### Reference host layout

| Piece | Value |
| --- | --- |
| App directory | `/opt/phoenix-rp` |
| App port | `3010` (systemd `phoenix-rp.service`, unit template in `scripts/phoenix-rp.service`) |
| Public preview | `https://next.phoenixrp.online` |
| Tunnel | existing Cloudflare Tunnel (`cloudflared tunnel run phoenix-site`) |
| Legacy stack | PM2 `site` on `:3000` and `bot` — still serving `phoenixrp.online`, left running untouched |

Hostname cutover is deliberately deferred: `phoenixrp.online` and `www` still point at `:3000` until the owner approves switching to the new app.

The tunnel config (`/root/.cloudflared/config.yml`) maps the public hostname to the app:

```yaml
ingress:
  - hostname: next.phoenixrp.online
    service: http://127.0.0.1:3010
  - hostname: phoenixrp.online
    service: http://127.0.0.1:3000
  - hostname: www.phoenixrp.online
    service: http://127.0.0.1:3000
  - service: http_status:404
```

To publish the new app on the main domain, change the `phoenixrp.online` / `www` entries to `http://127.0.0.1:3010` and restart the tunnel. Back up the file first (`cp config.yml config.yml.bak`); rollback is restoring the backup and restarting the tunnel.

```bash
cloudflared tunnel route dns phoenix-site next.phoenixrp.online  # once per hostname
pm2 restart tunnel                                               # cloudflared is PM2-managed here
curl -sI https://next.phoenixrp.online | head -1                 # expect 200
```

Firewall note: UFW only allows SSH on this host; public traffic arrives through the tunnel, so the app port does not need to be opened.

## Updating a deployed server

```bash
cd /opt/phoenix-rp
git pull
npm install --legacy-peer-deps
npm run build
sudo systemctl restart phoenix-rp.service
```

Until the repository is pushed to GitHub, sync files with `rsync`/`scp` (excluding `node_modules`, `.next`, `.env.local`) and run the same build/restart commands.

## APISIX (optional gateway)

Use APISIX in front of the app for WAF/rate-limit/IP rules/logging. Point upstream to the app port (e.g. `127.0.0.1:3010`). Do not expose admin ports publicly; keep keys secret.

## Notes

- Do not commit `.env.local`.
- Keep README, CHANGELOG, `/docs` site pages, privacy/terms, and these docs updated with behavior changes.
- Creator: Sejed (https://sejed.dev).



## Error monitoring and incident reports

The global `ClientErrorMonitor` records uncaught browser errors, unhandled promise rejections, and same-origin API responses with HTTP 500 or higher. The root `global-error.tsx` boundary reports fatal root-render failures. Reports are sent best-effort to `POST /api/errors`; failures in the diagnostics endpoint must not replace or interrupt the original application error.

Incidents are stored in Supabase `public.error_incidents` by migration `20261222000800_error_incident_logger.sql`. Repeated matching errors within a short window update an occurrence counter rather than creating a new row each time. The staff page and its APIs require every permission in `ALL_PERMISSIONS`; checking a display name or role label is not an authorization mechanism.

The incident copy endpoint joins the incident with `audit_logs` from the 60 seconds immediately before its latest occurrence. It includes actor, action, route/page, timestamp, and sanitized details. Diagnostic text and metadata redact credential-like fields. Do not add request bodies, cookies, authorization headers, session tokens, or secrets to error metadata.

For an existing Supabase installation, apply the new migration before relying on persistent incident storage. No new external service or background worker is required. The existing recommended production profile remains 2 vCPU, 4 GB RAM, and 40 GB SSD; a host that also runs Supabase/PostgreSQL should use at least 4 vCPU and 8–16 GB RAM. Linux VPS hosting remains the recommended deployment target; supported managed Node/container platforms are described in `HOSTING.md`, while static-only hosting is not supported.
