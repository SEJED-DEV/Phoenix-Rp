## 2026-12-23 — Configurable Discord log channels

- Removed Discord and FiveM channel IDs from the API and page source. A single server-only `DISCORD_LOG_CHANNELS_JSON` configuration now drives the UI channel list and API allow-list.
- Added safe parsing and validation for configured channel IDs and names; an unconfigured source fails closed instead of exposing arbitrary channel access.

## 2026-12-23 — Security hardening and configurable deployment

- Restricted browser push subscription endpoints to known HTTPS push providers, validated subscription key sizes, and prevented endpoint ownership from being reassigned between accounts.
- Bounded push test payloads and notification navigation URLs; removed the hardcoded VAPID contact fallback.
- Reduced public diagnostic intake limits and stopped trusting arbitrary `X-Forwarded-For` values for visitor rate-limit identity.
- Required an Origin header for owner-approved deployment requests.
- Expanded GitHub Actions to run lint, TypeScript, tests, production build, and dependency vulnerability audit on pushes and pull requests.
- Added required Discord owner and integration environment variables to installation documentation.

## 2026-12-23 — Configurable installation owner

- Removed the hardcoded Discord owner ID from application authorization and fresh-install SQL seeding.
- Added server-only `PHOENIX_OWNER_DISCORD_ID`; the configured account receives the locked Owner role on login. With the setting absent, no account receives implicit owner access.
- Added a forward migration that clears the legacy seeded Owner-role assignment so the configured owner can be bootstrapped cleanly.
- Documented the required owner setting in `.env.example` and `HOSTING.md`.

## 2026-12-23 — Dedicated Discord and FiveM channel views

- Replaced the single channel dropdown with a dedicated channel navigation grid in both Discord Logs and FiveM Logs. Each channel has a distinct selectable view and active-channel state; switching channels clears the previous channel's messages and resets its filters before loading the selected channel.
- Preserved channel-scoped history, pagination, Components V2 rendering, and advanced filters. Updated the in-site staff documentation.
- Source changes are committed to GitHub only; production has not been deployed or restarted.

## 2026-12-23 — Discord log renderer build fix

- Fixed TypeScript narrowing in the Components V2 renderer by rendering nested layout nodes only when they expose child nodes. Leaf media and link components remain rendered by their dedicated branches.
- Updated the in-site staff log documentation. This is a source-only fix; production has not been deployed or restarted.

## 2026-12-23 — Unified Logs workspace

- Renamed the staff navigation item and website audit page from Activity Logs to Logs.
- Made the `/staff/logs` landing page a mandatory source selector on every visit; the selection is never persisted. Staff choose Discord Logs, FiveM Logs, or Website Logs. Existing member-specific `?user=` links are carried through the selector into Website Logs, with numeric Discord ID validation corrected.
- Added Discord message browsing for the seven channels in the Discord server's Cortex Logs category and FiveM anti-cheat browsing for the five channels in its Fivem Logs category. Messages are fetched server-side with the existing bot credential, staff permission checks, channel allow-listing, and cursor-based pagination; the bot token is never sent to the browser.
- Kept existing website audit search, filters, and exports under Website Logs. New application submission audit events now include their submission ID, and application audit entries link to an individual, permission-protected submission page.
- Normalized a nullable pathname in the public header and ignored invalid configured navigation destinations; this addresses the SiteHeader test failure found during CI review.
- Updated the in-site user guide. Production has not been deployed or restarted.

## 2026-12-23 — Desktop-only Activity Logs

- Restricted the `/staff/logs` explorer to desktop and laptop browsers. Mobile user agents receive a clear desktop-only explanation and a return link to the Staff Workspace instead of mounting the interactive log explorer or loading its audit data.
- Preserved the existing signed-in staff permission check and left other staff pages, login behavior, routes, and APIs unchanged. The user-agent check is a device-experience gate, not a security boundary.
- Updated the in-site user guide. Source changes are committed to GitHub `main`; production has not been deployed or restarted.

## 2026-12-23 — Custom responsive navigation and account menus

- Rebuilt the public mobile navigation as a first-party disclosure panel instead of relying on the browser's native `details/summary` behavior. The panel uses the configured navigation links, indicates the current route, includes the theme selector, and closes on navigation, outside interaction, or Escape.
- Refined public desktop navigation with clear active-route states and improved focus indicators. Public account and theme dropdowns now expose their controlled panels and restore focus when dismissed with Escape.
- Added a matching custom account dropdown to the desktop staff workspace while retaining the existing mobile account actions, permission-filtered sidebar links, notification counts, and route destinations.
- Improved staff navigation's current-page semantics and keyboard dismissal for the mobile workspace drawer. No route definitions, API authorization rules, role permissions, login/logout endpoints, or deployment behavior were changed.
- Updated the standalone and in-site user guides. These are source changes on GitHub `main`; production has not been deployed or restarted.

## 2026-12-22 — Global server error capture and Discord role clarity

- Added a Next.js `onRequestError` instrumentation handler that records unhandled server request/render/action errors in the Error Center with sanitized route, error, stack, and request context metadata. Existing browser, route-boundary, and root-boundary reporting remains in place.
- Updated member role controls and success messages to clearly state that assignment/removal applies to both Phoenix website access and the mapped Discord role.

## 2026-12-22 — Error Center quiet-period resolution

- Unresolved incidents are automatically marked resolved once 48 hours pass without another occurrence, based on `last_seen_at`; the sweep runs when the owner opens or refreshes the Errors Center.
- Every automatic closure stores and displays a note explaining that the incident went quiet and that inactivity does not prove the underlying cause was fixed. A later recurrence is recorded as a new incident.
- Added migration `20261222001300_error_incident_resolution_note.sql` for the resolution-note field.

## 2026-12-22 — Member role provisioning

- Staff can assign a Phoenix website role to a member already present in the saved Discord directory even if that member has never completed Phoenix OAuth login.
- Manual member role assignment/removal now updates the mapped Discord guild role as well as the Phoenix database. The API rejects unlinked roles, reports missing bot permissions or role hierarchy, and attempts a Discord rollback if the database write fails.
- The role API provisions a minimal profiles row from the saved Discord username/avatar before assigning the role. It does not create an authenticated session or send a welcome notification.
- Made profiles.last_login_at nullable so provisioned profiles remain distinguishable from accounts that have actually logged in; the normal OAuth callback continues to set it on login.
- Existing authorization checks, protected-owner handling, staff-management restrictions, and the profile foreign key remain enforced.
- Added forward migration 20261222001200_allow_unlogged_member_profiles.sql. Apply it before deploying this change.
- Production has not been deployed or restarted.

## 2026-12-22 — Discord member-sync rebuild

- Fixed a PL/pgSQL name collision in the atomic page function by renaming its local role iterator to `v_role_id`; this prevents it from conflicting with the `staff_user_roles.role_id` column in the upsert conflict target.

- Replaced the per-page sequence of independent snapshot, role-history, and role-assignment writes with the service-role-only `apply_discord_member_page` PostgreSQL transaction.
- Each Discord page now commits member identity/snapshot updates, detected role-history events, and Discord-sourced Phoenix role assignments atomically. A failed operation rolls back the whole page; retrying a page is safe.
- Manual role assignments are preserved. Only assignments sourced from Discord are reconciled against the member's current mapped Discord roles.
- Added migration `20261222000900_atomic_discord_member_page.sql`, a typed RPC client, a distinct incident stage, and focused persistence tests.
- Existing pagination, scan lease, role import, departure finalization, and staff UI remain in place. Apply the new migration before deploying this code.
- Production has not been deployed or restarted.

- Added forward migration `20261222001000_fix_atomic_discord_member_page_role_id_ambiguity.sql` for already-migrated databases; the original migration is also corrected for fresh installations. Apply the forward migration before retrying production scans.

- Fixed the `staff_user_roles_discord_id_fkey` failure: directory snapshots still include every Discord guild member, while automatic Phoenix role assignments are now inserted only when that member has a matching `profiles.discord_id`. Manual assignments and non-profile directory records remain untouched.
- Added forward migration `20261222001100_fix_discord_member_profile_role_assignments.sql`; apply it before retrying production scans. Fresh installations also receive the corrected logic from the earlier atomic migrations.

## 2026-12-22 — Daily updates

- Added explicit stage-level diagnostics to member-directory scans, separating Discord fetches from Supabase directory reads/writes and role-assignment operations. Sanitized nested network causes are now included in server logs and incident metadata.
- Supabase member-directory snapshot reads now retry thrown transient network failures up to two times with bounded backoff (three attempts total). Structured Supabase query errors and non-network exceptions are not retried; the final failure retains its cause for incident diagnostics.
- Discord member-directory page fetches now retry transient network failures with bounded backoff and retain safe nested network cause details (error name, cause, system code, and syscall) for server incidents.
- The Errors Center now offers **Copy all incidents**, exporting every stored incident in paginated batches up to a 20,000-record safety limit.
- Bulk export uses the existing full-access authorization and no-store response policy.

### Expanded browser diagnostics

- Client incidents now include a privacy-limited browser snapshot: locale/time zone, viewport/screen dimensions, pixel ratio, online and visibility state, service-worker control state, and navigation type.
- The Errors Center now displays captured user-agent and sanitized diagnostic metadata alongside stack traces, with a focused hydration-mismatch hint for React error #418.
- Staff incident list and initial page queries now load the metadata needed for investigation. No cookies, storage contents, full URLs, query strings, request bodies, or page content are collected.

### Errors Center hydration and release build fix

- Fixed a missing comma in the in-site changelog data that prevented the latest `main` revision from compiling.
- Fixed a hydration mismatch in the Errors Center by formatting incident timestamps deterministically in UTC instead of relying on server/browser locale and time-zone defaults.
- Documented the React hydration failure mode and the safe timestamp-rendering rule.
- This is a source correction only; production deployment still requires explicit owner approval in the Staff Update Center.

### Discord sync diagnostics and site-settings rendering

- Added server-side incident records for failed Discord member-directory scan stages, including the safe operation name, sanitized exception/stack, actor, and a correlation identifier. Browser responses now return a generic failure instead of exposing raw server exception text.
- Added automatic recovery for server-recorded sync incidents only after the same scan and same operation succeeds; a successful page from another scan cannot resolve the incident.
- Added a whitelisted scan operation to the browser API diagnostic metadata; request bodies, scan identifiers, and credentials are not copied into the report.
- Kept the separate `site_settings` prerender warning under investigation; it is not assumed to be the cause of the Discord sync failure.
- Updated the in-site developer documentation and operational incident guide. Machine requirements and hosting compatibility remain unchanged: recommended 2 vCPU / 4 GB RAM / 40 GB SSD; Linux VPS is the reference deployment, with managed Node/container options requiring platform-specific scheduling changes.
- Production remains unchanged. Deploy only after owner approval in the Staff Update Center.

### Owner Errors & Incident Center

- Added automatic capture for uncaught browser errors, unhandled promise rejections, Next.js root rendering failures, and same-origin API responses returning HTTP 500 or higher.
- Added persistent Supabase incident records with deduplication, timestamps, source, route, severity, occurrence counts, and available signed-in actor context.
- Added a full-permission-only Staff Errors Center with incident cards, technical details, refresh, and a copyable JSON report containing the 60 seconds of recorded activity immediately before the latest occurrence.
- Added server-side permission enforcement for both the page and incident APIs; access requires every permission in the current permission registry.
- Redact credential-like fields and values from diagnostic text and activity metadata. Diagnostic intake is best-effort and must not interrupt the original request or page.
- Added migration `20261222000800_error_incident_logger.sql`. Apply the repository migrations to existing Supabase installations before expecting incident persistence.
- This release is committed to GitHub `main`; production remains unchanged until explicit owner approval in the Staff Update Center.

### Discord role directory, member history, and deployment documentation

- Added a global Discord member/role directory sync with one shared lock, Discord rate-limit retries, manual owner-triggered scans, and a daily 24-hour scheduler.
- Added Discord role import and login-time mapping into Phoenix site roles, while preserving manually assigned roles and respecting intentionally excluded role mappings.
- Added member role history, departure cleanup, and controlled restoration records; external actor details are shown only when Discord audit data can verify them.
- Added persistent application review score saving and updated the staff settings labels for Manage Site Roles.
- Added deployment-machine sizing and hosting-platform guidance to the self-hosting documentation.
- Fixed the internal Discord sync route's Next.js Cache Components build incompatibility by removing the unsupported `dynamic = "force-dynamic"` route export. The route remains request-driven through its handlers.
- The first attempted deployment of this feature set failed at the build stage and was rolled back. Migration `20261222000700_discord_role_sync_scheduler` was successfully applied and remains in the database; this changelog entry does not mean the release is deployed.

### Application review safeguards and live staff workspace

- Added a floating, translucent glass navigation rail for desktop staff workspaces (1200px and wider), retaining the existing collapsible rail, compact-screen layout, and mobile drawer/bottom navigation.
- Corrected TypeScript nullability and permission-key narrowing in the application review and member-management APIs; made review context optional for embedded review components and aligned the approval test with the 70/100 rule.

- Enforced a server-side minimum score of 70/100 for application approvals; the API calculates the total from the current form rubric instead of trusting a client-provided total.
- Prevented applicants from reviewing their own submissions, including the locked Owner account.
- Restricted approval of staff-member applications to the locked Owner or a reviewer with an Admin role and every permission in the staff permission registry.
- Updated the review interface to show the approval threshold, disable approval below 70, and explain self-review and staff-applicant restrictions.
- Made the shared staff workspace refresh its active route automatically every 20 seconds while visible, and on window focus/tab visibility changes, without a full browser reload.
- Updated the standalone user guide, developer guide, and README with the new rules and refresh behavior.

### Release notification cadence and approval proxy

- Added durable Supabase state for staff release notices, with a 15-minute global dispatch cooldown and a 24-hour reminder cadence while a release remains pending.
- Resolve pending reminders when a newer release supersedes the previous SHA, the owner starts deployment, or production catches up with GitHub main.
- Preserve the original public host and protocol through the maintenance reverse proxy so owner approval requests pass same-origin validation behind Cloudflare.
- Added the release notification cooldown tables to the production migration and consolidated Supabase schema.
- The deployment-status server is installed separately on the VPS; its logo rendering still needs a read-only inspection before its dynamic branding can be corrected safely.

### Phoenix Command Suite, profile, and notifications

- Replaced the staff workspace shell and visual system with a new command-suite layout, responsive navigation, animated page transitions, refreshed overview cards, and redesigned deployment center surfaces.
- Rebuilt the member profile with a dedicated Discord identity header, role display, device notification settings, community shortcuts, and responsive layouts.
- Added staff-only release-review notifications and friendly public deployment announcements, delivered to the in-site inbox and subscribed browser devices when VAPID is configured.
- Improved push setup with secure service-worker registration, VAPID key validation, stale-key subscription recovery, and clearer browser push-service troubleshooting.
- Kept in-site notifications available as the durable fallback when browser push is unavailable.
- Production still requires explicit owner approval in the Staff Update Center before deployment.

# Changelog

## 2026-12-22

- Added Discord Components V2 message rendering for containers, sections, text displays, thumbnails, media galleries, separators, files, and link buttons, so Cortex logs are no longer reduced to bot avatar/author metadata when the message body is component-based.
- Added shared advanced Discord and FiveM log filters for keyword/message ID, author name or Discord ID, date range, bot-only, embeds/Components V2, and attachments. Filters apply to the currently loaded channel history.

- Removed the unnecessary `DISCORD_GUILD_ID` environment dependency from log retrieval: the approved channel IDs are already fixed to Phoenix RP guild `1537457377689866431`; only the server-side `DISCORD_BOT_TOKEN` is required.
- Replaced the native channel `select` with an accessible custom dropdown matching the staff interface, including outside-click and Escape dismissal, active-channel indication, and clear configuration/permission errors.

- Member profiles now show only the three most recent role-history actions to keep the profile compact. The **Check more** link opens Activity Logs with that member’s Discord ID preselected, and the user filter can be cleared or changed normally.

- Expanded Discord member role diagnostics: failed Discord role API calls now create server-side Error Center incidents containing the HTTP status, Discord error code/message, operation, target/role identifiers, and sanitized network exception details. Browser API-failure reports now capture structured error codes and incident correlation IDs without collecting role-change reasons or full request bodies.

- Production deployments remain owner-approved: GitHub pushes never automatically restart the live application, and every release requires an explicit approval in the Staff Update Center.
- The guarded updater uses a shared non-blocking lock, preserves approved server-only media/binaries, refuses unpublished application changes or local-only commits, applies pending migrations, builds, restarts only the Phoenix RP app service, verifies local health, and attempts rollback on failure.
- The owner Update Center presents the incoming release, changed files, production state, and downtime confirmation before queueing a deployment.
- No scheduled deployment timer or unattended deployment is installed.


- Centralized the public header, mobile bottom bar, account dropdown, and footer in a shared root frame so application pages, dynamic application forms, documentation, profile, legal pages, and the custom 404 receive consistent public navigation. Staff routes keep their dedicated workspace navigation.
- Added database-driven `/apply/[slug]` routing so every active form listed by the Apply Center can open its own application page, not only the legacy whitelist form.
- Replaced the old 404 scene with a first-party responsive Phoenix RP not-found page, using the configured community logo and direct links back to the homepage and documentation.
- Refreshed the Staff Operations overview with live Discord metrics, permission-aware quick actions, recent member activity, and a clear account-access summary. Removed the Audit/recent-event preview from the overview; the dedicated Activity Logs page remains available.
- Expanded the public User Guide with detailed instructions for Discord sign-in, desktop/mobile navigation, account menus, profiles, themes, notifications, applications, role eligibility, staff modules, deployment status, and troubleshooting. Added a standalone `docs/USER_GUIDE.md`.
- Added `HOSTING.md`, a complete independent self-hosting manual covering Linux prerequisites, Supabase, Discord OAuth, secrets, migrations, systemd, reverse proxies/tunnels, verification, updates, backups, and security. Linked it from the README without assuming the Phoenix RP production domain or infrastructure.
- Fixed dynamic icon asset resolution so relative uploaded logo/favicon paths resolve against `NEXT_PUBLIC_SITE_URL` first, matching the deployed app and navbar instead of a potentially different canonical host.
- Fixed the owner deployment API's same-origin validation behind Cloudflare/reverse proxies by checking forwarded/host headers, and redirect accepted update requests to the live `/deployment-status/` page.
- Documented the repository's main-only workflow: changes are committed directly to `main`, no branches or pull requests are created unless the owner asks, and commits require detailed release-note-style descriptions.


- Added an owner-only Application Update Center with GitHub `main` comparison, missing-commit summaries, server working-tree/local-commit detection, and a guarded systemd update/build/restart workflow. Staff see update notices; local server changes block automatic deployment until approved changes are published directly to GitHub main.
- Updated the Application Update Center troubleshooting destination to Sejed.dev Support (`https://sejed.dev/support`).

## 2026-12-21

- Made staff logs easier to scan with friendly action labels, per-user chips/filters, and exports that follow the active filters. Audit events are still stored individually with Discord identity when available.
- Added owner-only settings links to the desktop login dropdown and mobile account menu, and gave the fallback Owner role all five app permissions.
- Added an idempotent `service_role` grants migration for site settings, staff roles, profiles, notifications, push subscriptions, and audit logs. Existing Supabase projects need it for owner settings saves and audit writes.
- Polished the staff settings hub and clarified Site Customise save and Discord role import error messages.
- Fixed Site Customise saves: each section PATCH updates only its own `site_settings` columns, returns normalization warnings/values, rejects invalid bodies/current-row read failures safely, refreshes server-rendered site chrome after save, and touches `site_settings.updated_at` via migration trigger.
- Added the Apply Center: `/apply` hub and `/apply/whitelist` with the exact 12 bilingual Season III character questions and 100-point rubric, Discord login plus optional guild-role eligibility, one active submission per form (pending or on hold), and a staff Application Center (`/staff/applications`) with form editing, eligible-role checkboxes, score-capped review, a 70/100 approval threshold, self-review protection, and elevated approval permissions for staff applicants.
- Added `application_forms` and `application_submissions` tables, the `applications.manage` permission (Owner, Whitelister, Head Whitelister), service-role-only access, and an idempotent historical whitelist import script (`scripts/import-whitelist-applications.py`). Approval does not automatically assign Discord roles or send DMs.
- Added subtle page-switch fade/blur animations via a named `page-swap` ViewTransition in `src/app/template.tsx` with opacity/filter-only CSS, keeping fixed navigation anchored and honoring reduced motion across all view-transition pseudo-elements.
- Added persistent staff role ordering (`staff_roles.sort_order`) seeded from live Discord guild positions (Owner first, Admin/User last), owner-only up/down reorder controls, and append-to-end ordering for new/imported roles.

## 2026-12-20

- Fixed audit logging on the server by granting `service_role` access to `audit_logs`/`push_subscriptions` (migration added) and by surfacing insert/config errors in the audit logger. New actions now record again.
- Improved staff logs with per-user filters/chips and clearer export/refresh flow; logs remain stored per event with Discord user identity where available.
- Refreshed staff panel/settings UI: Discord stats shown as their own boxed overview, settings hub/subpages polished, and Site Customise sections now use dropdowns with previews and per-section save buttons.
- Hardened Discord role import request handling (accepts selected role IDs, clearer errors) and kept role import owner-only.

## 2026-12-19

- Added owner-controlled maintenance mode with custom title/message/ETA, safe defaults, and a `SITE_MAINTENANCE=1|0` server override. Locked owner and settings managers can still browse while maintenance is on.
- Added **Site Customise** to `/staff/settings` for taskbar links, custom desktop quick-menu items, maintenance copy, and landing/tour copy safety validation; nav/context hrefs reject unsafe protocols.
- Added owner-only Discord connection status and Discord role import into the staff role manager; bot token and guild ID stay server-only and are never rendered in UI/API responses.
- Made the desktop/mobile taskbar and right-click quick menu DB-driven from `site_settings`, with safe fallbacks and configurable labels/links.
- Redesigned the “Take the tour” section as a cinematic split-screen with a numbered itinerary, banner visual, status/connect chips, and Discord/connect CTAs; reduced-motion behavior is unchanged.
- Hardened staff-page protection with a real `404` for unauthenticated/non-staff requests and shared signed session-token verification; added role fallback defaults so Owner/Admin/User remain visible.
- Split owner settings into a hub with subpages (`/staff/settings/site-customise`, `/staff/settings/roles`), locked the maintenance toggle to server env control, and fixed Discord role import by resolving selected role IDs server-side with clearer errors.
- Updated schema, README, CONTRIBUTING, in-site docs, privacy, and terms for the new settings, Discord status checks, and maintenance behavior.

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
- Added staff Control Center (`/staff`) with DB-managed roles/permissions, configurable locked Owner bootstrap, and staff-only access checks.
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
