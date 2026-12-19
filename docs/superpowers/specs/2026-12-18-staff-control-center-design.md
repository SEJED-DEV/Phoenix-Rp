# Staff Control Center follow-up design

## Intent

Fix the staff role editor so it shows the roles already stored in Supabase, add role safety rules, replace `/staff/members` with an advanced audit-log explorer, remove profile/push UI from the staff panel, and make `/staff/settings` an owner-only roles/permissions area reached by a gear icon on `/staff`. Staff statistics should come from the Discord guild rather than local placeholder counts.

## Goals

- Existing roles always render, even when Supabase embedded joins fail.
- Owner cannot be edited or removed; User cannot be removed; at least one role must retain `panel.access` + `roles.manage`.
- `/staff/logs` shows all audit events with search, filters, sorting, details, and export.
- `/staff/settings` and role APIs are 404 for everyone except the locked owner (`985444871722631199`).
- Staff page shows live Discord server stats and has no profile/push card.

## Non-goals

- No changes to `phoenixrp.online`, PM2 `site`/`bot`/`tunnel`, or Discord OAuth redirect configuration.
- No attempt to fix browser push-service failures from the staff page; push settings remain only on `/profile`.
- No cloud Supabase; local self-hosted Supabase remains the source of truth.

## Constraints

- Next.js 16 App Router, TypeScript, Supabase SSR/admin client, CSS Modules.
- Public site remains DB-driven with safe fallbacks.
- All `/staff/*` pages and staff APIs must return 404 for unauthorized users.
- Sensitive values stay encrypted; audit log content remains plaintext in v1.
- README, CHANGELOG, in-site docs, privacy, and terms must stay accurate.

## Approaches

1. **Keep embedded Supabase joins and add retries.** Rejected: joins are the reason the role list can be empty and retries do not fix relationship errors.
2. **Load roles and permissions as separate queries and merge in app code.** Chosen: deterministic, works with RLS/service role and local Supabase, and testable with pure helpers.
3. **Expose Discord stats through a new bot proxy.** Rejected: unnecessary service and would touch existing bot/service wiring; copy the existing bot token/guild ID into the next app env instead and call Discord REST server-side.

## Design

- `src/lib/staff/roles.ts`: `listStaffRoles(db)` runs two flat queries and merges them; pure `mapRoleRows` helper is unit tested.
- `src/lib/staff/role-guards.ts`: pure helpers `isProtectedRole`, `canDeleteRole`, and `canRemoveAdminCapability` enforce locked Owner, non-deletable User, and at-least-one-admin.
- `/api/staff/roles` and `/api/staff/roles/[id]` use owner-only access plus these guards.
- `/api/staff/logs` accepts `q`, `action`, `category`, `discordId`, `from`, `to`, `sort`, and `limit`; returns rows, available actions/categories, and counts.
- `/staff/logs` is a client log explorer using the API: searchable, filterable, sortable, expandable detail rows, CSV/JSON export, live refresh.
- `src/lib/discord-stats.ts`: server-only `getDiscordGuildStats()` uses `DISCORD_BOT_TOKEN` + `DISCORD_GUILD_ID`; returns safe zeros when missing/errored.
- `/staff` renders Discord stats, keeps member activity and audit preview, removes the profile/push card, and shows a gear link only to the owner.
- `/staff/settings` renders `RolesManager` and is owner-only (404 otherwise). `/staff/roles` redirects there to keep one settings surface.
- Docs/README/CHANGELOG updated in the same change.
