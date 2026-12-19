# Changelog

## 2026-12-18

- Added a DB-driven homepage **Tour** section (first section after hero) with safe defaults and a Supabase migration.
- Added staff role editing with locked Owner protection and protected default User role (Owner-only settings area).
- Hardened staff access: `/staff/*` pages and staff APIs return 404 for non-staff or not-logged-in users.
- Replaced `/staff/members` with `/staff/logs`: searchable/filterable/sortable audit log explorer with details and CSV/JSON export.
- Staff Control Center now shows live Discord server stats (when bot token + guild ID are configured) and owner-only settings gear.
- Improved push enable flow with stale-subscription reset/retry and clearer push-service error messaging (push settings remain on `/profile`).
- Set up local self-hosted Supabase on the next-site VPS (Docker, localhost-only ports) and configured the next app to use it; applied site/staff migrations locally.
- Deployed to `next.phoenixrp.online` (port 3010) only; `phoenixrp.online` and PM2 `site/bot/tunnel` untouched.

## 2026-12-17

- Added Discord bot login flow for `next.phoenixrp.online` (`/api/auth/login`, callback, logout, session) using the same bot credentials pattern as the main site.
- Replaced login button with Discord avatar + username after authentication (desktop + mobile), with logout menu.
- Added staff Control Center (`/staff`) with DB-managed roles/permissions, locked Owner bootstrap for `sejed.dev` (985444871722631199), and staff-only access checks.
- Added `/staff/roles` and `/staff/members` pages with role icons/colors and member role tags.
- Added profile page (`/profile`) with account/role info and device push-notification controls.
- Added in-header notification bell + dropdown (mark read / mark all read) with empty-state UI.
- Added welcome notification on first successful Discord login.
- Added PWA support (manifest, service worker, install prompt with 24h dismiss cooldown; no prompt after install).
- Added web-push subscription/test endpoints and service worker push handling (VAPID-configured).
- Added app-level AES-GCM encryption helper for sensitive stored values (Discord access token / push subscription keys).
- Added audit logging for auth/push/UI actions and a staff activity log panel (DB-backed when configured).
- Restyled profile/staff pages to match the site control-center theme and restored original docs content.
- Deployed to `next.phoenixrp.online` (port 3010) only; `phoenixrp.online` and PM2 `site/bot/tunnel` untouched.

## 2026-12-16

- Made all public website content DB-driven through `site_settings` (single-row config) with safe fallbacks when Supabase env is missing.
- Added editable content for branding, metadata, navigation labels, hero/about/join copy, features, story, rules, tutorial, footer, and legal page text.
- Added smooth theme crossfade animation (View Transitions API with reduced-motion/unsupported-browser fallback).
- Added page enter transition animation for route changes.
- Updated mobile navigation to a fixed bottom bar with Discord login button and menu (theme selector moved into menu).
- Updated desktop header actions to a Login dropdown (Discord login + Join Discord).
- Fixed mobile bottom bar/menu clickability (page transition overlay no longer blocks taps) and removed horizontal page-shift animation.
- Pointed the Login button to the real Discord bot login flow (`https://phoenixrp.online/api/auth/login`) on the main site.
- Updated docs, legal pages, schema, and changelog for the DB-config workflow.
