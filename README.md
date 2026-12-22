# Tunisian Phoenix RP — Website

Official website for **[Tunisian Phoenix RP](https://phoenixrp.online)**, a Tunisian FiveM roleplay community.

> Born from fire, built by the community.

This app is a Next.js (App Router) + TypeScript site with Supabase-backed theme persistence and public site settings. It includes the public landing page, Discord login, staff control center, owner-only settings, in-site docs/privacy/terms/changelog pages, and an owner-controlled maintenance screen.

**Created by [Sejed](https://sejed.dev) (sejed.dev).**  
Repository: https://github.com/SEJED-DEV/Phoenix-Rp

## What’s in the site

- **Landing page (`/`)** — full-viewport cinematic hero over the configured community video, a cinematic split-screen tour with numbered itinerary and join/connect CTAs, DB-driven server spec strip, about section, four roleplay paths, a three-step onboarding, and a join card.
- **Apply Center (`/apply`, `/apply/whitelist`)** - DB-driven application hub with the exact Season III whitelist character form (12 bilingual questions, 100-point rubric), Discord login and configurable role eligibility, one pending application per form, and a staff Application Center (`/staff/applications`) to edit forms/eligibility and score, approve, or deny submissions. Approval is final and does not automatically assign Discord roles or send DMs.
- **Docs (`/docs`)** — a detailed, user-first manual for accounts, navigation, applications, notifications, staff tools, and troubleshooting, with a separate **Developer docs** view for technical details.
- **Changelog (`/changelog`)** — on-site summary of notable changes.
- **404 (`not-found`)** — first-party responsive Phoenix RP not-found page with community branding and clear recovery links.
- **Dynamic site settings** — all public site data lives in the single-row `site_settings` Supabase table: name/short name, canonical URL, tagline, Discord/connect/login URLs, logo/favicon, hero video/poster, banner, server specs, footer year, metadata title/description/keywords, shared UI labels (JSONB), every landing-page heading/caption/CTA, the four city paths, three onboarding steps and tour itinerary (JSONB), taskbar links and quick-menu items (JSONB), maintenance copy, and optional bot info. Safe fallback defaults keep the site running before Supabase is configured. The dynamic `/icon` route uses the configured uploaded logo and resolves relative media against the deployed application URL. Only the legal footer sentence structure is fixed; its year and community name are configurable.
- **Privacy (`/privacy`)** and **Terms (`/terms`)** — kept up to date with actual behavior.
- **Theme system** — 4 themes: `phoenix` (default), `light`, `dark`, `system` (follows device). Choice is saved to Supabase so it persists across device/browser resets. The header control is a dropdown (`ThemeSwitcher`) with a check mark on the active theme.
- **Page transitions** — App Router navigation fades and blurs between pages via a named `page-swap` React `ViewTransition` in `src/app/template.tsx` with opacity/filter-only CSS (so fixed chrome stays anchored), a `.page-transition` no-JS fallback, and a broad reduced-motion override.
- **Interface details** — a fixed, always-visible floating translucent pill navbar (takes no layout space), a background hero video (/videos/hero-loop.mp4, 12.4s silent loop) with poster fallback and hardened autoplay retry, a blurred banner backdrop behind the about section, a themed custom scrollbar, and an owner-configured right-click quick menu on desktop. Text inputs keep the native menu, and the custom menu is disabled on touch pointers.
- **Staff & owner settings** — Discord login, `/staff` control center, `/staff/logs` audit explorer, `/staff/applications` Application Center, and `/staff/settings` for the locked owner to edit Site Customise maintenance/landing/tour copy, taskbar links, quick-menu items, roles, and Discord role imports. The owner-only `/staff/updates` center reports the automatic deployment service and live release status. A persistent systemd timer checks GitHub `main` approximately every two minutes and automatically applies migrations, builds, restarts, and health-checks approved releases; no manual SSH deployment or Update Center button is required. `/staff/*` pages and staff APIs return `404` for unauthenticated/non-staff users.

## Tech stack

- Next.js 16 (App Router, `src/` directory, Turbopack)
- React 19 + TypeScript
- Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- CSS theme tokens + CSS Modules

## Getting started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create your env file:
   ```bash
   copy .env.example .env.local
   ```
   Set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Create the DB table (Supabase SQL editor): run [`supabase/schema.sql`](./supabase/schema.sql).
4. Run the dev server:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000.

## Guides

- [User Guide](./docs/USER_GUIDE.md) — how players, applicants, and staff use the website and its features.
- [Self-Hosting Guide](./HOSTING.md) — complete steps to deploy an independent copy on your own Linux server, Supabase project, and hostname. It does not depend on the Phoenix RP production domain or infrastructure.
- [Developer Guide](./docs/DEVELOPER_GUIDE.md) — architecture, code, APIs, and development workflow.

## Project structure

```text
src/
  app/
    page.tsx                 # Landing page
    layout.tsx               # Root layout, fonts, metadata, theme boot
    globals.css              # Theme tokens + base styles
    api/theme/route.ts       # Theme preference API (GET/POST)
    icon.tsx                 # Dynamic favicon from site settings
    apply/page.tsx           # Public Apply Center hub
    apply/[slug]/page.tsx    # Database-driven application form route\n    apply/whitelist/page.tsx # Whitelist application form
    staff/applications/page.tsx # Staff Application Center
    docs/page.tsx            # In-site docs (user/dev toggle)
    changelog/page.tsx       # On-site changelog
    not-found.tsx            # First-party branded 404 page
    privacy/page.tsx         # Privacy policy
    terms/page.tsx           # Terms of service
  components/
    SiteHeader.tsx           # Fixed floating pill header + desktop login dropdown
    SiteConfigProvider.tsx   # Client site config context
    MobileNav.tsx            # Fixed mobile bottom bar + menu
    ThemeSwitcher.tsx        # Theme dropdown (radiogroup popover)
    HeroVideo.tsx            # Hero loop, fades, poster fallback, autoplay retry
    ContextMenu.tsx          # Custom desktop right-click menu
    Reveal.tsx               # Scroll reveal observer
    SiteFooter.tsx           # Footer
    DocsContent.tsx          # User guide + developer docs content
    PublicSiteFrame.tsx      # Shared header/footer for every public route
  lib/
    theme.ts                 # Theme types/constants
    site.ts                  # Server-side site settings reader
    site-config.ts           # Site config types, defaults, placeholders
    supabase/                # Supabase client/server/middleware helpers
supabase/
  schema.sql                 # theme_preferences + site_settings tables + RLS
  migrations/                # Incremental SQL migrations
```

## Theme persistence

- Themes: `phoenix` (default), `light`, `dark`, `system`.
- Stored in Supabase table `public.theme_preferences` (keyed by a random `visitor_id`) when Supabase env is configured.
- `/api/theme` reads/writes the preference; the client also keeps a local copy for fast loading.
- If Supabase env is missing/placeholder, the site runs normally and theme falls back to browser cookie/local storage.
- See `/docs` (Developer tab) for details.

## Site settings

- Run `supabase/schema.sql` (or the migrations in `supabase/migrations/`) in your Supabase project, then edit the single `site_settings` row.
- `site_url` is the canonical URL and the base used to resolve relative favicon/logo paths; `metadata_*` fields control the page title suffix, description prefix and keywords.
- `ui_labels` is a JSONB object of shared navigation/action labels (Login, Join Discord, Docs, back to top, etc.), so header, footer and menus stay in sync.
- `paths` and `steps` are JSONB arrays of `{ "title": "...", "description": "..." }`; the app reads them directly, so no code edit is needed to change the copy.
- Text fields may use `{site}` (full name) and `{short}` (short name) placeholders; changing `site_name` propagates everywhere those placeholders are used.
- Bot info (`bot_title`, `bot_description`, `bot_invite_url`) is optional. The main public site does not publish bot details, so no bot values are hardcoded; the block appears only when you set them.
- `nav_links` and `context_menu` are JSONB arrays for the taskbar and desktop quick menu; both are validated and only allow safe internal/HTTPS-style destinations.
- `tour_kicker`, `tour_title`, `tour_subtitle`, and `tour_items` drive the split-screen tour section; `maintenance_enabled`, `maintenance_title`, `maintenance_message`, and `maintenance_eta` drive the coming-back-soon screen. Locked owner/settings managers can still browse while maintenance is on. `SITE_MAINTENANCE=1|0` on the server overrides the DB flag in either direction.
- The owner edits these through `/staff/settings` → **Site Customise**. Discord bot connection details come from server-only `DISCORD_BOT_TOKEN` and `DISCORD_GUILD_ID`; the UI shows only connection status and role names, never token/guild values.
- Admin changes require an update to the database row or the owner settings UI — no redeploy.

## Scripts

- `npm run dev` — start dev server
- `npm run build` — production build
- `npm run start` — run production server
- `npm run test` — Vitest test suite
- `npm run lint` — lint

## Production deployment\n\nRoutine releases are deployed automatically after a commit is pushed to GitHub `main`. The host setup enables `phoenix-rp-auto-update.timer`, which checks for updates approximately every two minutes. See [HOSTING.md](./HOSTING.md#automatic-deployments-from-github-main) for the update lifecycle and monitoring commands.

The reference host runs this app as a **systemd** service and exposes it through its own reverse proxy/tunnel. A persistent systemd timer polls GitHub `main` and deploys new releases automatically. Each installation must configure its own domain, tunnel, database, and credentials; the self-hosting guide does not depend on the reference host.

```bash
# one command on a fresh Linux host (installs Node if missing, builds, starts systemd, enables automatic updates)
APP_PORT=3010 bash scripts/setup-host.sh

# manual equivalent
cd /opt/phoenix-rp
npm install --legacy-peer-deps
npm run build
systemctl enable --now phoenix-rp.service   # unit template: scripts/phoenix-rp.service

# checks
curl -sI http://127.0.0.1:3010 | head -1
journalctl -u phoenix-rp.service -f
```

Routing a hostname to the app:

```bash
cloudflared tunnel route dns <tunnel-name> <hostname>   # creates the CNAME for the tunnel
# then add to ~/.cloudflared/config.yml:
#   - hostname: <hostname>
#     service: http://127.0.0.1:3010
pm2 restart tunnel    # only if cloudflared is managed by PM2
```

Notes:

- Never stop or reconfigure unrelated services to free a port — pick another port (`APP_PORT=3011`).
- This build enables **Cache Components**; cookie-reading routes declare `export const instant = false` (see `src/app/layout.tsx`). The Supabase session refresh lives in `src/proxy.ts` (the `middleware.ts` convention is deprecated in Next 16).
- Supabase is optional at runtime; without env values the theme falls back to cookie/localStorage.
- Before deploying, apply new migrations in `supabase/migrations/` in order (including `20261221000000_site_settings_updated_at.sql`, `20261221000001_role_sort_order.sql`, `20261221000002_application_center.sql`, and `20261221000003_application_permissions.sql`) to the local Supabase instance. To migrate legacy whitelist rows once, run `python3 scripts/import-whitelist-applications.py --dry-run` then without `--dry-run` with `SUPABASE_URL` (or `NEXT_PUBLIC_SUPABASE_URL`) and `SUPABASE_SERVICE_ROLE_KEY` exported. `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, and the optional `SITE_MAINTENANCE` override belong only in server-side `.env.local`.

## APISIX (security gateway / reverse proxy)

For hosting behind an APISIX gateway (WAF, rate limit, IP rules, logging), use:

```bash
# 1) Install APISIX quickstart (Docker)
curl -sL https://run.api7.ai/apisix/quickstart | sh

# 2) Verify
curl -sI http://127.0.0.1:9080 | grep Server

# 3) Get admin key
docker exec apisix-quickstart cat /usr/local/apisix/conf/config.yaml | grep -A3 "admin_key"
```

Then configure GeoIP/WAF plugins and create a route pointing upstream to the app (e.g. `127.0.0.1:3010` for Next.js). See the full APISIX Admin API route example in the project notes/docs; keep admin key secret and restrict exposed ports on the VPS firewall.

## Community

- Discord and connect links are configured in the `site_settings` table (no hardcoded community links in the app).
- Website: https://phoenixrp.online

## Tests

```bash
npm run test
```

Tests use Vitest + Testing Library (`jsdom`) and cover theme/env logic and core page rendering.

## Creator / License

- Creator: **[Sejed](https://sejed.dev)** (https://sejed.dev)
- License: see [LICENSE](./LICENSE) (private/use allowed with attribution to Sejed / sejed.dev).

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Please keep `README.md`, `CHANGELOG.md`, and the in-site `/docs` + `/privacy`/`/terms` pages updated with any behavior changes.


## Staff panel / auth / notifications (next.phoenixrp.online)

- Discord login routes: `/api/auth/login`, `/api/auth/callback`, `/api/auth/logout`, `/api/auth/me`
- Staff Control Center: `/staff` (requires `panel.access`; non-staff/non-logged-in users get 404)
- Owner settings: `/staff/settings` (owner-only gear on `/staff`; manages DB roles/permissions)
- Roles API/UI: `/api/staff/roles` + `/staff/settings` (Owner locked/first, User default/non-deletable, owner-only reorder via up/down controls + `POST /api/staff/roles/reorder`, at least one admin-capable role required)
- Activity logs: `/staff/logs` (search/filter/sort/export audit logs)
- Application Center: `/apply` hub, `/apply/whitelist` public form, `/staff/applications` (form editing, eligible Discord roles, 100-point review scoring, final approve/deny)
- Profile: `/profile` (push notification device settings; not shown inside staff panel)
- Notifications: header bell + `/api/notifications*`
- Push: `/api/push/subscribe`, `/api/push/test` (requires VAPID keys)
- PWA: `/manifest.webmanifest` + `public/sw.js` + install prompt

### Required env (server)
- `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_REDIRECT_URI`
- `SESSION_SECRET`
- `SUPABASE_SERVICE_ROLE_KEY` (for staff/notifications DB writes)
- `ENCRYPTION_KEY` (AES-GCM for sensitive stored values)
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (for push)
- `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID` (optional; live Discord server stats on `/staff`)

### DB migrations
Apply migrations in `supabase/migrations/` (including staff panel, role icons/audit logs, and tour section migrations) to the local/self-hosted Supabase DB before using staff features.
