# Phoenix RP — Error Monitoring & Incident Reports

## Overview

Phoenix RP automatically records supported application failures so the owner can investigate incidents without asking visitors to open browser developer tools. The Errors & Incidents Center is available at `/staff/errors`.

## Access control

The page and both staff APIs require **every permission in the current `ALL_PERMISSIONS` registry**. The check is enforced on the server for every request. A role name, account display name, or client-side navigation state is never sufficient. If a new permission is added to the registry, the full-permission requirement automatically includes it.

## What is captured

- Uncaught browser runtime errors.
- Unhandled JavaScript promise rejections.
- Fatal root rendering errors caught by Next.js `global-error.tsx`.
- Same-origin application API responses returning HTTP 500 or higher.

Each incident records its source, severity, message, stack when available, route, environment, timestamp, occurrence count, and signed-in actor when available. Repeated matching errors within a short interval are grouped by fingerprint. An unresolved incident is automatically closed after 48 hours without a new occurrence, measured from `last_seen_at`; the Errors Center stores and displays a note clarifying that inactivity is not proof of a fix. The automatic sweep runs whenever the owner opens or refreshes the Errors Center. If the same issue occurs again after closure, it is recorded as a new incident.

## Errors Center rendering

Incident timestamps are rendered in an explicit UTC ISO-like format. Do not use environment-dependent `toLocaleString()` output during the initial render of client components: server and browser locale/time-zone differences can produce a React hydration mismatch (including minified React error #418).

## Discord member-sync network failures

Discord member-directory page requests retry transient network failures with bounded backoff. The Supabase snapshot `directory_read` stage also retries thrown transport-level failures up to two times (three attempts total), using 250 ms and 750 ms delays. Structured Supabase query errors and non-network exceptions are not retried. If all attempts fail, the original stage and final nested cause are retained for server incident diagnostics. Safe network fields help distinguish connection resets/refusals and timeouts without recording URLs, bot tokens, authorization headers, or response payloads. A generic `TypeError: fetch failed` alone is not enough to identify the network root cause; inspect nested cause fields and host network/DNS logs.

The Errors Center **Copy all incidents** action exports all stored incidents in pages, up to a safety cap of 20,000 records, as formatted JSON. The export is restricted by the same full-access permission check as the Errors Center and is copied to the administrator's clipboard.

## Browser environment snapshot

Client-side incidents include a limited environment snapshot: browser locale and time zone, viewport and screen dimensions, device pixel ratio, online/visibility state, service-worker support/control state, and navigation type. The incident card exposes this metadata alongside the user-agent string and stack trace. The snapshot deliberately excludes full URLs, query strings, cookies, storage contents, request bodies, and page content. It describes the browser at report time; it is not proof that a particular browser feature caused the failure.

## One-minute activity report

Use **Copy incident + 60s activity** on an incident card. The copied JSON contains the incident and recorded audit events from the 60 seconds immediately before its latest occurrence. Activity entries include the recorded actor, action, page, timestamp, and sanitized details.

The timeline is based on events that were actually written to `audit_logs`. It cannot reconstruct actions that were never logged, events that happened only inside an external service, or activity that occurred after the incident.

## Privacy and safety

Diagnostic data is intentionally limited. Credential-like keys and values are redacted before storage or report generation. Never add cookies, authorization headers, passwords, access tokens, session secrets, raw form answers, or private request bodies to diagnostic metadata.

The public intake endpoint is best-effort: a logging failure must not make the original page or API failure worse. Incident access is protected by server-side permission checks and database access uses the Supabase service role only.

## Database setup

Apply `supabase/migrations/20261222000800_error_incident_logger.sql` to an existing Supabase project. New installations should apply the full migration directory in order. The table is `public.error_incidents`; Row Level Security is enabled and direct anon/authenticated access is revoked.

## Hosting and machine requirements

No separate worker, queue, or third-party monitoring service is required. The existing Phoenix RP runtime and Supabase database store incidents. The recommended production machine remains **2 vCPU, 4 GB RAM, and 40 GB SSD** on Ubuntu/Debian. If the same VPS also hosts Supabase/PostgreSQL, use **at least 4 vCPU and 8–16 GB RAM**. A Linux VPS is recommended; compatible managed Node/container platforms are documented in [HOSTING.md](../HOSTING.md). Static-only hosting is not supported.


## Discord member-directory sync diagnostics

The `POST /api/staff/members` scan workflow records server-side incidents for failed `scan_start`, `scan_page`, and `scan_complete` operations. Page failures now carry an explicit stage: `discord_fetch`, `directory_read`, `directory_upsert`, `role_events_insert`, `role_mapping_read`, `role_assignments_read`, `role_assignments_delete`, or `role_assignments_upsert`. This separates Discord API failures from Supabase reads and writes. Thrown network exceptions retain a sanitized nested cause snapshot (error name/message and available system code/syscall); structured database errors retain the stage and sanitized message. The browser receives a generic failure response and incident ID, never raw server exception details.

A server-recorded incident is automatically resolved only when the same operation succeeds for the same scan. A successful page from another scan, a page from a different stage, or an unrelated API request cannot resolve it. Client-side HTTP failure records remain separate from server operation records.

Diagnostic metadata never includes the scan UUID, cursor, request body, Discord tokens, cookies, authorization headers, or response payloads. The server logs the correlation ID, stage, and sanitized network details for operational investigation.

## Runtime and hosting

This change adds no worker, timer, or additional service. The existing deployment sizing remains recommended at **2 vCPU, 4 GB RAM, and 40 GB SSD** (or **4 vCPU and 8–16 GB RAM** when Supabase/PostgreSQL share the VPS). A Linux VPS remains the reference environment. Railway, Render, and Fly.io require platform-specific scheduling/deployment adjustments; Vercel requires background-worker separation for long-running Discord scans; static-only hosting is unsupported. See [HOSTING.md](../HOSTING.md).

## Atomic Discord member page persistence

The staff member scan now sends each fetched Discord page to the service-role-only PostgreSQL function `apply_discord_member_page`. Within one database transaction it locks and reads prior member snapshots, writes the current directory rows, appends role-change events, and reconciles only `assignment_source = 'discord'` staff-role assignments. Manual assignments are not removed by Discord reconciliation. If any step fails, PostgreSQL rolls back the entire page so a repeated page request cannot leave a partially updated directory. The server incident stage is `directory_page_transaction`.

Apply `supabase/migrations/20261222000900_atomic_discord_member_page.sql` before deploying the application code. This migration adds no worker, timer, or hosting requirement. The existing sequential Discord pagination and global scan lease remain unchanged.
