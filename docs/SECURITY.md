# Phoenix RP Security Notes

## Installation owner

Set `PHOENIX_OWNER_DISCORD_ID` in the server-only application environment. It must be the Discord user ID of the account that owns this installation. Never expose it through a `NEXT_PUBLIC_` variable.

The configured account receives the locked Owner role on successful login. With the variable unset, the application grants no implicit owner access. For an existing installation, apply migration `20261223000100_configurable_owner.sql`; it removes the legacy seeded Owner-role assignment so the configured account can be bootstrapped on its next login.

## Server-specific Discord configuration

The owner Discord user ID is configured with `PHOENIX_OWNER_DISCORD_ID`. Discord and FiveM log channel IDs are configured through `DISCORD_LOG_CHANNELS_JSON`, a JSON object with `discord` and `fivem` arrays of `{ "id": "numeric-channel-id", "name": "lowercase-channel-name" }` objects. The same server-side allow-list powers the staff UI and the message API. Keep both values in the private server environment, not source control or client variables.

## Push subscriptions

The subscription API accepts HTTPS endpoints only from supported browser push providers, checks P-256 and authentication key lengths, and rejects attempts to claim another account's endpoint. Push test payloads are bounded and navigation targets are restricted to same-origin relative paths.

## Diagnostic intake

The public error intake limits request size and per-identity frequency through the atomic `consume_rate_limit` PostgreSQL function. Counters and event records are stored in Supabase; no process-local maps or in-memory counters are used. Visitor identity keys are SHA-256 hashed before storage. If the database limiter is unavailable, intake fails closed with HTTP 503. The Rate Limit Center displays the blocked windows recorded in `rate_limit_events`.

## Deployment request protection

The owner-approved update endpoint requires an Origin header and compares it against the configured and ingress host values. Keep the app behind a trusted reverse proxy and do not expose the internal Node port directly.

## Remaining host-level hardening

The current systemd application service still runs as root because the in-app updater performs privileged filesystem and systemd operations. Do not simply change `User=root` to an unprivileged account: the updater would fail, and granting broad sudo access would create a different security problem. The next host-hardening change should split deployment execution into a root-owned, narrowly scoped helper with a validated request queue, then run Next.js under a dedicated unprivileged service account.

## CI

The GitHub Actions quality workflow runs ESLint, TypeScript validation, Vitest, a production build, and `npm audit --audit-level=high` for pushes and pull requests.
