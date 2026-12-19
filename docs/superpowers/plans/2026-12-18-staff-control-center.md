# Staff Control Center follow-up Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix role listing and safety rules, add an advanced logs explorer, add owner-only settings with Discord stats, and keep docs/deploy consistent.

**Architecture:** Flat Supabase queries replace embedded joins for roles. Pure helpers hold role safety rules. Discord guild stats are fetched server-side with the existing bot token/guild ID. Staff UI stays server-rendered where access checks happen, with client components only for interactive managers.

**Tech Stack:** Next.js 16 App Router, TypeScript, React 19, Supabase service-role client, Vitest + Testing Library, CSS Modules.

**Spec:** `docs/superpowers/specs/2026-12-18-staff-control-center-design.md`

## Global Constraints

- Do not touch `phoenixrp.online`, PM2 `site`, `bot`, or `tunnel`.
- All `/staff/*` pages and staff APIs return 404 for non-logged-in/non-staff users; `/staff/settings` and role APIs return 404 for non-owners.
- Locked owner Discord ID is `985444871722631199`; Owner cannot be edited, renamed, unlocked, or deleted.
- `User` is a default role and cannot be deleted.
- At least one role must retain both `panel.access` and `roles.manage`.
- No cloud Supabase; local self-hosted Supabase only.
- Update README, CHANGELOG, in-site docs, privacy, and terms with behavior changes.
- Required checks before deploy: `npx tsc --noEmit`, `npx eslint --max-warnings=0`, `npm run test`, `npm run build`.

## Review Focus

- Existing roles render when an embedded Supabase join fails; test `mapRoleRows` with flat rows.
- Removing the last admin role is rejected even when the request patches permissions directly; test `canRemoveAdminCapability`.
- `User` deletion is rejected from both UI and API; test `canDeleteRole`.
- Non-owner accessing `/staff/settings`, role APIs, or logs API gets 404/403-equivalent; verified in code and live smoke test.
- Missing Discord credentials or Discord API failure does not break `/staff`; test safe fallback stats.

---

### Task 1: Role loading and safety helpers

**Files:**
- Create: `src/lib/staff/roles.ts`
- Create: `src/lib/staff/role-guards.ts`
- Create: `src/lib/staff/__tests__/roles.test.ts`
- Modify: `src/app/api/staff/roles/route.ts`
- Modify: `src/app/api/staff/roles/[id]/route.ts`
- Modify: `src/app/staff/roles/page.tsx`
- Modify: `src/components/RolesManager.tsx`

**Interfaces:**
- Produces: `listStaffRoles(db): Promise<RoleRow[]>`, `mapRoleRows(roles, perms): RoleRow[]`
- Produces: `canDeleteRole(role): boolean`, `canRemoveAdminCapability(role, permsByRole): boolean`
- Consumes: `createAdminClient()` from `@/lib/supabase/admin`

- [ ] **Step 1: Write failing tests for flat role mapping and guards**

```ts
import { describe, expect, it } from "vitest";
import { mapRoleRows } from "../roles";
import { canDeleteRole, canRemoveAdminCapability } from "../role-guards";

describe("mapRoleRows", () => {
  it("merges permissions from flat rows onto roles", () => {
    expect(mapRoleRows(
      [{ id: "r1", name: "Admin", color: "#fff", icon: "shield", description: "", locked: false, is_system: true }],
      [{ role_id: "r1", permission_key: "panel.access" }]
    )[0].permissions).toContain("panel.access");
  });
});

describe("role guards", () => {
  it("keeps Owner and User non-deletable", () => {
    expect(canDeleteRole({ id: "1", name: "Owner", locked: true, is_system: true })).toBe(false);
    expect(canDeleteRole({ id: "2", name: "User", locked: false, is_system: true })).toBe(false);
  });
  it("rejects removing the last admin role", () => {
    expect(canRemoveAdminCapability(
      { id: "r1", name: "Admin", locked: false, is_system: true },
      { r1: ["panel.access", "roles.manage"] }
    )).toBe(true);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -- src/lib/staff/__tests__/roles.test.ts`
Expected: FAIL with missing modules/functions.

- [ ] **Step 3: Implement helpers and wire them into role pages/APIs**

Use two flat queries (`staff_roles` then `staff_role_permissions`) in `listStaffRoles`; never rely on nested embeds. Keep owner-only access on `/api/staff/roles`, `/api/staff/roles/[id]`, and the roles/settings pages. Delete endpoint returns `role_locked` for Owner/User. PATCH returns `must_keep_one_admin_role` when the last admin capability would be lost.

- [ ] **Step 4: Run tests and type check**

Run: `npm run test -- src/lib/staff/__tests__/roles.test.ts && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/staff src/app/api/staff/roles src/app/staff/roles/page.tsx src/components/RolesManager.tsx
git commit -m "fix(staff): load existing roles and protect default roles"
```

---

### Task 2: Advanced audit log explorer

**Files:**
- Create: `src/app/staff/logs/page.tsx`
- Create: `src/components/LogsExplorer.tsx`
- Modify: `src/app/api/staff/logs/route.ts`
- Delete: `src/app/staff/members/page.tsx`

**Interfaces:**
- Produces: `GET /api/staff/logs` returning `{ logs, actions, categories, counts, isOwner }`
- Consumes: `audit_logs` rows and `PERMISSIONS.PANEL_ACCESS`

- [ ] **Step 1: Write failing test for log row filtering/export helper**

```ts
import { describe, expect, it } from "vitest";
import { filterLogRows } from "@/components/LogsExplorer";

describe("filterLogRows", () => {
  it("filters by query and category", () => {
    const rows = [
      { id: "1", action: "auth.login.success", username: "sejed.dev", details: {}, created_at: "2026-12-18T00:00:00Z" },
      { id: "2", action: "push.test.sent", username: "sejed.dev", details: {}, created_at: "2026-12-18T00:01:00Z" },
    ];
    expect(filterLogRows(rows, { q: "login", category: "all", action: "all" })).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/components/__tests__/logs.test.tsx`
Expected: FAIL with missing export.

- [ ] **Step 3: Implement API and explorer UI**

API accepts `q`, `action`, `category`, `discordId`, `from`, `to`, `sort`, `limit`; derives `category` from action prefix; returns counts by action and category. UI provides search box, category/action/user/date filters, sortable columns, expandable detail rows, refresh button, and CSV/JSON export. Keep 404 for non-staff.

- [ ] **Step 4: Run test, lint, and type check**

Run: `npm run test -- src/components/__tests__/logs.test.tsx && npx eslint --max-warnings=0 && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/staff/logs src/components/LogsExplorer.tsx src/components/__tests__/logs.test.tsx src/app/api/staff/logs/route.ts
git rm src/app/staff/members/page.tsx
git commit -m "feat(staff): replace members page with advanced audit log explorer"
```

---

### Task 3: Discord guild statistics

**Files:**
- Create: `src/lib/discord-stats.ts`
- Create: `src/lib/__tests__/discord-stats.test.ts`
- Modify: `src/app/staff/page.tsx`

**Interfaces:**
- Produces: `getDiscordGuildStats(): Promise<DiscordGuildStats>`
- Consumes: `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`

- [ ] **Step 1: Write failing test for safe fallback**

```ts
import { describe, expect, it } from "vitest";
import { emptyGuildStats } from "../discord-stats";

describe("emptyGuildStats", () => {
  it("returns safe zeros", () => {
    expect(emptyGuildStats()).toEqual({
      name: "Discord", members: 0, online: 0, roles: 0, boostTier: 0, boostCount: 0, available: false,
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/lib/__tests__/discord-stats.test.ts`
Expected: FAIL with missing export.

- [ ] **Step 3: Implement server-only Discord fetch with safe fallback**

Use Discord REST endpoints `/guilds/{id}?with_counts=true` and `/guilds/{id}/roles`. Call with `Authorization: Bot <token>`. Cache briefly in-memory. Never expose token to client. On any error return `emptyGuildStats()`.

- [ ] **Step 4: Run test and type check**

Run: `npm run test -- src/lib/__tests__/discord-stats.test.ts && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/discord-stats.ts src/lib/__tests__/discord-stats.test.ts src/app/staff/page.tsx
git commit -m "feat(staff): show live Discord server stats"
```

---

### Task 4: Owner-only settings gear and staff panel cleanup

**Files:**
- Create: `src/app/staff/settings/page.tsx`
- Modify: `src/app/staff/page.tsx`
- Modify: `src/app/staff/roles/page.tsx`
- Modify: `src/app/globals.css` or `src/app/page.module.css` only if needed for gear styling

**Interfaces:**
- Consumes: `isOwner(session.userId)`, `getUserAccess`, `listStaffRoles`
- Produces: `/staff/settings` owner-only page containing `RolesManager`

- [ ] **Step 1: Write failing test for owner-only visibility helper**

```ts
import { describe, expect, it } from "vitest";
import { canSeeOwnerSettings } from "@/lib/staff/access";

describe("canSeeOwnerSettings", () => {
  it("only allows the locked owner", () => {
    expect(canSeeOwnerSettings("985444871722631199", ["panel.access"])).toBe(true);
    expect(canSeeOwnerSettings("123", ["panel.access", "roles.manage"])).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/lib/staff/__tests__/access.test.ts`
Expected: FAIL with missing export.

- [ ] **Step 3: Implement gear link and settings page**

On `/staff`, show a gear icon link to `/staff/settings` only when `isOwner(session.userId)`. `/staff/settings` calls `notFound()` unless owner. Move roles UI there; `/staff/roles` redirects to `/staff/settings` (`permanentRedirect`). Remove the “Your profile” card and push error text from `/staff`.

- [ ] **Step 4: Run test, lint, and type check**

Run: `npm run test -- src/lib/staff/__tests__/access.test.ts && npx eslint --max-warnings=0 && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/staff src/lib/staff/access.ts src/lib/staff/__tests__/access.test.ts
git commit -m "feat(staff): add owner-only settings gear and clean up staff panel"
```

---

### Task 5: Docs, deployment, and live verification

**Files:**
- Modify: `README.md`
- Modify: `CHANGELOG.md`
- Modify: `src/components/DocsContent.tsx`
- Modify: `src/app/privacy/page.tsx`
- Modify: `src/app/terms/page.tsx`

**Interfaces:**
- Consumes: completed Tasks 1-4

- [ ] **Step 1: Update docs to match behavior**

Document `/staff/logs`, `/staff/settings`, owner-only gear, Discord stats env vars, protected roles, and that push settings live only on `/profile`.

- [ ] **Step 2: Run required checks**

Run: `npx tsc --noEmit && npx eslint --max-warnings=0 && npm run test && npm run build`
Expected: PASS.

- [ ] **Step 3: Commit, push, and deploy**

Commit docs, push to `main`, build deploy tarball excluding env/node_modules/.next/.git, upload to `/opt/phoenix-rp`, copy `DISCORD_BOT_TOKEN` and `DISCORD_GUILD_ID` from `/var/www/phoenix-site/.env.local` into `/opt/phoenix-rp/.env.local` without printing values, restart only `phoenix-rp.service`.

- [ ] **Step 4: Live smoke checks**

Verify `/`, `/docs`, `/changelog`, `/staff`, `/staff/logs`, `/staff/settings` status codes, non-owner 404 behavior, role list populated, and Discord stats non-zero. Do not touch PM2 `site`/`bot`/`tunnel`.
