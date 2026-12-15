# Changelog

All notable changes to this project will be documented in this file.

The format is based on Keep a Changelog, and this project follows Semantic Versioning when releases begin.

## [Unreleased]

### Added
- On-site `/changelog` page (static entries) linked from the header, footer, and docs.
- Custom themed 404 page (`not-found.tsx`) using a vendored `SShehan716/shake-404` (MIT) desert scene, mapped to the active Phoenix/Light/Dark/System theme.
- Floating pill navbar: the header is a fixed, translucent, rounded bar (`.header-pill`) that floats over the page, stays visible while scrolling, and takes no layout space (hero padding + anchor scroll offsets clear it).
- Theme dropdown: the header theme control is now a disclosure button that opens a `role="radiogroup"` popover (Phoenix / Light / Dark / System) with check marks, outside-click and `Escape` close, and arrow-free keyboard support.
- About section backdrop: the banner image now sits behind the about copy as a heavy blur (`filter: blur(80px)`) with a gradient veil, matching the hero's depth.
- Custom context menu: right-click on desktop swaps the native menu for a brand menu (Home, The city, Docs, Discord, copy connect code, back to top) with arrow-key navigation; inputs and `[data-native-menu]` keep the native menu, and touch devices are untouched.
- Themed custom scrollbar (Firefox `scrollbar-color` + WebKit pseudo-elements) that follows the active theme.
- Context-menu unit tests plus `@testing-library` auto-cleanup in the test setup.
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
- Docs, Privacy, and Terms pages share the same landing-style visual treatment (hero-glow background, consistent spacing under the fixed header).
- Hero video autoplay hardened: retries on `loadeddata`/`canplay`, on tab visibility return, and on first user interaction; preload set to `auto`.
- Header navigation replaced the full-width bar with a fixed floating pill; mobile keeps the hamburger disclosure, the theme trigger drops its text label below 900px, and the join button hides on small screens.
- Hero video scrim rebalanced (slightly brighter, more saturated loop with a softer center vignette) so the footage reads without washing out the headline.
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
- UI pass deployed to the same `:3010` service (backup saved under `/root/phoenix-backups/`); verified home, `/docs`, `hero-loop.mp4`, and `hero-poster.jpg` all return 200, and the theme dropdown + context menu were exercised against `https://next.phoenixrp.online`.

### Notes
- `ERR_BLOCKED_BY_CLIENT` for `static.cloudflareinsights.com/beacon.min.js` was traced to the Cloudflare Web Analytics/RUM beacon injected by the proxy (not referenced by app source/build). Disable Cloudflare Web Analytics / Browser Insights for the hostname in the Cloudflare dashboard to remove it; ad blockers may also block it client-side.
- Community links: Discord https://discord.gg/XWTehUwsNb, Connect `cfx.re/join/bddk9b4`.
- Creator: Sejed (https://sejed.dev). Repo: https://github.com/SEJED-DEV/Phoenix-Rp.
