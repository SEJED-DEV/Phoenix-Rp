# Tunisian Phoenix RP — Website

Official website for **[Tunisian Phoenix RP](https://phoenixrp.online)**, a Tunisian FiveM roleplay community.

> Born from fire, built by the community.

This app is a Next.js (App Router) + TypeScript site with Supabase-backed theme persistence. It includes the public landing page and in-site docs/privacy/terms pages.

**Created by [Sejed](https://sejed.dev) (sejed.dev).**  
Repository: https://github.com/SEJED-DEV/Phoenix-Rp

## What’s in the site

- **Landing page (`/`)** — full-bleed cinematic hero over the community video (gradient headline, join CTAs, direct-connect code, live stat bar), partner strip, about section with the community banner, four roleplay paths, a three-step onboarding, and a join card.
- **Docs (`/docs`)** — in-site documentation with a **User guide** / **Developer docs** toggle.
- **Changelog (`/changelog`)** — on-site summary of notable changes.
- **404 (`not-found`)** — themed interactive desert 404 (vendored from `SShehan716/shake-404`, MIT) that follows the active site theme.
- **Privacy (`/privacy`)** and **Terms (`/terms`)** — kept up to date with actual behavior.
- **Theme system** — 4 themes: `phoenix` (default), `light`, `dark`, `system` (follows device). Choice is saved to Supabase so it persists across device/browser resets. The header control is a dropdown (`ThemeSwitcher`) with a check mark on the active theme.
- **Interface details** — a fixed, always-visible floating translucent pill navbar (takes no layout space), a background hero video (/videos/hero-loop.mp4, 12.4s silent loop) with poster fallback and hardened autoplay retry, a blurred banner backdrop behind the about section, a themed custom scrollbar, and a custom right-click context menu on desktop (Home, The city, Docs, Discord, copy connect code, back to top). Text inputs keep the native menu, and the custom menu is disabled on touch pointers.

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

## Project structure

```text
src/
  app/
    page.tsx                 # Landing page
    layout.tsx               # Root layout, fonts, metadata, theme boot
    globals.css              # Theme tokens + base styles
    api/theme/route.ts       # Theme preference API (GET/POST)
    docs/page.tsx            # In-site docs (user/dev toggle)
    changelog/page.tsx       # On-site changelog
    not-found.tsx            # Themed desert 404
    privacy/page.tsx         # Privacy policy
    terms/page.tsx           # Terms of service
  components/
    SiteHeader.tsx           # Fixed floating pill header + nav
    ThemeSwitcher.tsx        # Theme dropdown (radiogroup popover)
    MobileNav.tsx            # Mobile disclosure menu
    HeroVideo.tsx            # Hero loop, fades, poster fallback, autoplay retry
    ContextMenu.tsx          # Custom desktop right-click menu
    Reveal.tsx               # Scroll reveal observer
    SiteFooter.tsx           # Footer
    DocsContent.tsx          # User guide + developer docs content
    Shake404.tsx             # Themed 404 wrapper (desert scene)
  lib/
    theme.ts                 # Theme types/constants
    supabase/                # Supabase client/server/middleware helpers
supabase/
  schema.sql                 # theme_preferences table + RLS
```

## Theme persistence

- Themes: `phoenix` (default), `light`, `dark`, `system`.
- Stored in Supabase table `public.theme_preferences` (keyed by a random `visitor_id`) when Supabase env is configured.
- `/api/theme` reads/writes the preference; the client also keeps a local copy for fast loading.
- If Supabase env is missing/placeholder, the site runs normally and theme falls back to browser cookie/local storage.
- See `/docs` (Developer tab) for details.

## Scripts

- `npm run dev` — start dev server
- `npm run build` — production build
- `npm run start` — run production server
- `npm run test` — Vitest test suite
- `npm run lint` — lint

## Production deployment

The reference host (`5.175.245.13`) runs this app as a **systemd** service on port **3010** and exposes it through the existing **Cloudflare Tunnel** at **https://next.phoenixrp.online**. The older stack on port `3000` (PM2 `site` + `bot`) still serves `phoenixrp.online` and is intentionally left running and untouched; the apex cutover is deferred to the owner.

```bash
# one command on a fresh Linux host (installs Node if missing, builds, starts systemd)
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

- Discord: https://discord.gg/XWTehUwsNb
- Connect: `cfx.re/join/bddk9b4`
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

