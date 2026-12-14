# Changelog

All notable changes to this project will be documented in this file.

The format is based on Keep a Changelog, and this project follows Semantic Versioning when releases begin.

## [Unreleased]

### Added
- Initial Next.js 16 + TypeScript + Supabase app scaffold (`phoenix-app`).
- Branded landing page for Tunisian Phoenix RP (hero, about, paths, join sections) with live-site content.
- Hero background video component with fade-in/fade-out seamless loop and poster frame (`/videos/hero-loop.mp4`, 12s silent dark loop, 2.8 MB) and gradient fallback.
- Partner/community marquee strip on the landing hero.
- 4-theme system: **Phoenix** (default), **Light**, **Dark**, **System** (follows device preference).
- Theme switcher in header with local + DB persistence.
- Supabase-backed theme preference storage (`theme_preferences` table) via `/api/theme` (GET/POST).
- In-site documentation page (`/docs`) with User guide / Developer docs toggle.
- Privacy Policy (`/privacy`) and Terms of Service (`/terms`) pages.
- Project docs: `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `supabase/schema.sql`, `.env.example`.
- Vitest + Testing Library test setup and initial tests (`npm run test`).
- `LICENSE` (private/use allowed with attribution to Sejed / sejed.dev).

### Changed
- Landing page redesign pass: full-bleed centered hero over the background video (gradient headline, single CTA pair, inline connect code, stat bar), partner strip, image-backed about section, icon path cards, three-column steps, and a framed join card with a connection panel. Removed the stacked right-hand hero panel, the washed-out banner overlay, and the duplicated "Your story starts here." heading.
- Header/footer: visible navigation restored below 1100px (scrollable second row), logo mark now renders the image at 34px instead of clipping it into a 14px box, added large button and screen-reader-only utilities.
- Hero video is brighter/more saturated with a fixed dark cinematic scrim so the hero copy stays readable in every theme.
- Hero background replaced the 138s, 55 MB trailer with a curated 12.4s silent loop (2.8 MB) of dark, text-free night scenes (`hero-loop.mp4`) and a `hero-poster.jpg` first-paint frame; the full trailer is kept outside `public/`.
- Fixed mojibake (`â€”`) in landing copy; replaced with proper em dashes.
- Supabase clients/middleware now no-op gracefully when env is missing or placeholder values are used (site runs without Supabase configured; theme falls back to browser storage).
- README updated with creator credit (Sejed / sejed.dev), repo link, tests, and APISIX hosting notes.
- Migrated `src/middleware.ts` to `src/proxy.ts` (Next.js 16 deprecated the `middleware` convention).
- Root layout declares `export const instant = false` so cookie-based theming works with Cache Components prerendering.
- Footer copyright is static (`© 2026`) instead of reading the clock during prerender.
- `scripts/setup-host.sh`: resolves the real `npm` path, installs with `--legacy-peer-deps`, allows idempotent re-install of its own service, runs a health check, supports `INSTALL_DOCKER=1`.
- Added `scripts/phoenix-rp.service` systemd template.

### Deployed
- Reference server (`5.175.245.13`): `/opt/phoenix-rp` built and served by `phoenix-rp.service` on port `3010`; Cloudflare Tunnel ingress added for `next.phoenixrp.online`. The legacy PM2 `site` (`:3000`) and `bot` processes were left running and untouched. Cutover of `phoenixrp.online` / `www` to the new app is deferred until the owner approves.

### Notes
- Community links: Discord https://discord.gg/XWTehUwsNb, Connect `cfx.re/join/bddk9b4`.
- Creator: Sejed (https://sejed.dev). Repo: https://github.com/SEJED-DEV/Phoenix-Rp.
