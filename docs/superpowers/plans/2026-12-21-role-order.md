# Role Order Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add persistent, editable staff-role ordering seeded from the live Discord guild hierarchy, with Owner first and built-in Admin/User last.

**Architecture:** Add `staff_roles.sort_order`, backfill it from the exact live role IDs and Discord positions, expose it through `listStaffRoles`, add an owner-only reorder endpoint that validates a full ID permutation, and render accessible up/down controls in `RolesManager`. New and imported roles append after the current maximum so existing order is never disturbed.

**Tech Stack:** Supabase/Postgres migrations, Next.js 16.5.1 route handlers, TypeScript, React 19.3.1, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-21-apply-center-roles-and-transitions-design.md`

## Global Constraints

- Deploy only `root@5.175.245.13:/opt/phoenix-rp`; restart only `phoenix-rp.service`; never touch PM2 `site`/`bot`/`tunnel` or `phoenixrp.online`.
- Required checks before deploy: `npx tsc --noEmit`, `npx eslint --max-warnings=0`, `npm run test`, `npm run build`.
- Locked owner ID remains `985444871722631199`; Owner always has all permissions and cannot be edited, renamed, deleted, or moved from first.
- User cannot be renamed or deleted; protected roles cannot be deleted.
- At least one editable role must keep `panel.access` + `roles.manage`; PATCH/DELETE guards stay unchanged.
- Role APIs remain owner-only; non-owner gets `404`.
- Read `node_modules/next/dist/docs/` before coding, per `AGENTS.md`.
- Update `README.md`, `CHANGELOG.md`, in-site docs, `/privacy`, and `/terms` when behavior/data changes.

## Review Focus

- Unknown/duplicate/missing role IDs in reorder: must reject with `400 invalid_order` and write nothing; pinned by validator tests.
- Attempt to move Owner below another role: must reject with `400 owner_not_first`; pinned by validator tests.
- New role creation: must append at `max(sort_order) + 1`; pinned by create-route test.
- Discord import: must sort selected roles by descending Discord position and append after the max; pinned by import-route helper test.
- Keyboard/mobile reorder: up/down controls must be real buttons with accessible names and disabled boundaries; pinned by `RolesManager` test.

---

### Task 1: Database column and exact Discord-order backfill

**Files:**
- Create: `supabase/migrations/20261221000001_role_sort_order.sql`
- Modify: `supabase/schema.sql`

**Interfaces:**
- Consumes: live `staff_roles` UUIDs from the production database and Discord `position` values fetched read-only from the configured guild.
- Produces: `public.staff_roles.sort_order integer not null default 0` plus index `staff_roles_sort_order_idx`.

- [ ] **Step 1: Write the migration**

Use this exact backfill order (Discord position descending, then built-ins last). `sort_order` values are zero-based:

| sort_order | staff_roles.id | name |
|---:|---|---|
| 0 | `46751056-1797-4d86-ad84-c71cd4544d50` | Owner |
| 1 | `d9e60ae7-7904-49c1-80b9-7f47d11edccb` | 👑 \| Founder |
| 2 | `608876eb-d0ab-449c-8f11-15a76865b37d` | 〽️ \| Co_Founder |
| 3 | `6c51b37b-82cb-4888-b694-fd95274e28d3` | Server Supervisor |
| 4 | `6efbf821-98c0-414a-9fc7-9df518913a1a` | Server Manager |
| 5 | `8749f454-ba64-45ae-b757-081c83dc96eb` | Developer |
| 6 | `3519da7f-bb98-43af-99a8-ddf291a018c0` | High Rank |
| 7 | `d312e22d-a656-4407-a561-40d324e2cfa7` | ♾️\| Head Whitelister |
| 8 | `8422c2b8-a754-45aa-b395-c656cd44be49` | 🔧 \| Admin |
| 9 | `d29c53c7-3161-4447-93cf-3249bbe48c63` | Whitelister |
| 10 | `cd1287b0-0d17-4c46-9280-8a39cd44bc2f` | 🌐 \| Media Manager |
| 11 | `b60614ab-8968-4780-bcac-2b78ea4a00d2` | 🧾 \| Tickets access |
| 12 | `44824775-6aaf-48a8-8b53-7577e22ebdd5` | 🎫 \| Support Team |
| 13 | `2de704e7-0bfe-4577-8a81-631c4d0d67ea` | 🖥️ \| PC Checker |
| 14 | `52716faa-ff7f-4947-a4a0-a1cfd1285cf6` | ⚜️ \| Designer |
| 15 | `09a9cacf-51ea-432c-98e5-2a3d794cdf7a` | ⚙️ \| Staff Team |
| 16 | `bf997d0e-6345-4982-ab7e-0a837ad76032` | ✅ \| Staff Accepted |
| 17 | `20d57a03-5e16-4038-a564-78da8aaa072a` | TP \| discord-logs-access |
| 18 | `2e0bf8c0-14ed-47b9-8eeb-28351308e9bf` | Admin |
| 19 | `9419864c-1555-41ae-aa09-1cff3bd3c26c` | User |

The migration must be idempotent:
- `alter table public.staff_roles add column if not exists sort_order integer not null default 0;`
- `create index if not exists staff_roles_sort_order_idx on public.staff_roles (sort_order);`
- `update public.staff_roles set sort_order = n where id = '...';` for every row above.
- After the explicit updates, assign any unmapped role `sort_order = greatest(coalesce((select max(sort_order) from public.staff_roles), -1) + row_number() over (order by name), 0)` using a CTE/update pattern, so future custom roles are not all tied at zero.
- Mirror the column and index in `supabase/schema.sql` in the `staff_roles` table definition.

- [ ] **Step 2: Verify migration shape**

Run: `git diff -- supabase/migrations/20261221000001_role_sort_order.sql supabase/schema.sql | Select-String -Pattern "sort_order|staff_roles_sort_order_idx"`
Expected: column, index, and all 20 backfill IDs appear.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/20261221000001_role_sort_order.sql supabase/schema.sql
git commit -m "feat(roles): add Discord-ordered sort_order to staff roles"
```

---

### Task 2: Expose sort_order through role reads

**Files:**
- Modify: `src/lib/staff/roles.ts`
- Modify: `src/lib/staff/__tests__/roles.test.ts`
- Modify: `src/lib/__tests__/staff-roles.test.ts`

**Interfaces:**
- Consumes: `staff_roles.sort_order` from Task 1.
- Produces: `StaffRoleRow.sort_order: number`; `listStaffRoles(db)` returns roles ordered by `sort_order`, then `name`.

- [ ] **Step 1: Write failing tests**

In `src/lib/staff/__tests__/roles.test.ts`:

```ts
it("preserves sort_order when mapping role rows", () => {
  const mapped = mapRoleRows([{
    id: "r1", name: "Moderator", color: "#5865f2", icon: "shield",
    description: "", locked: false, is_system: false, sort_order: 7,
  }], []);
  expect(mapped[0].sort_order).toBe(7);
});
```

In `src/lib/__tests__/staff-roles.test.ts`, update the custom role fixture to include `sort_order: 4` and assert fallback rows have `sort_order` `0`, `1`, `2`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/staff/__tests__/roles.test.ts src/lib/__tests__/staff-roles.test.ts`
Expected: FAIL because `sort_order` is not mapped.

- [ ] **Step 3: Implement role reads**

In `src/lib/staff/roles.ts`:
- Add `sort_order: number` to `StaffRoleRow` and `RoleDbRow`.
- `mapRoleRows` returns `sort_order: role.sort_order ?? 0`.
- `withDefaultRoles` fallback rows get `0`, `1`, `2` in Owner/Admin/User order.
- `listStaffRoles` selects `sort_order` and changes ordering to `.order("sort_order").order("name")`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/staff/__tests__/roles.test.ts src/lib/__tests__/staff-roles.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/staff/roles.ts src/lib/staff/__tests__/roles.test.ts src/lib/__tests__/staff-roles.test.ts
git commit -m "feat(roles): read and sort roles by sort_order"
```

---

### Task 3: Reorder validator

**Files:**
- Create: `src/lib/staff/role-order.ts`
- Create: `src/lib/staff/__tests__/role-order.test.ts`

**Interfaces:**
- Consumes: `StaffRoleRow` from Task 2.
- Produces:
  - `export type RoleOrderResult = { ok: true; orderedIds: string[] } | { ok: false; error: "invalid_order" | "unknown_role" | "duplicate_role" | "owner_not_first" }`
  - `export function validateRoleOrder(roles: StaffRoleRow[], orderedIds: unknown): RoleOrderResult`

- [ ] **Step 1: Write failing tests**

```ts
it("accepts a full permutation that keeps Owner first", () => {
  const roles = [owner, admin, user].map((r, i) => ({ ...r, sort_order: i }));
  expect(validateRoleOrder(roles, ["owner", "user", "admin"])).toEqual({
    ok: true,
    orderedIds: ["owner", "user", "admin"],
  });
});

it.each([
  [["owner", "admin"], "invalid_order"],
  [["admin", "owner", "user"], "owner_not_first"],
  [["owner", "admin", "admin"], "duplicate_role"],
  [["owner", "admin", "missing"], "unknown_role"],
])("rejects %j with %s", (ids, error) => {
  expect(validateRoleOrder([owner, admin, user], ids)).toEqual({ ok: false, error });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/staff/__tests__/role-order.test.ts`
Expected: FAIL because the validator does not exist.

- [ ] **Step 3: Implement the validator**

Rules:
- `orderedIds` must be an array of strings.
- Its length must equal `roles.length`, else `invalid_order`.
- Every ID must exist in `roles`, else `unknown_role`.
- No duplicate IDs, else `duplicate_role`.
- The first ID must be the role whose `locked === true || name === "Owner"`, else `owner_not_first`.
- Reordering never mutates permissions, so no admin-capability check is needed here; existing PATCH/DELETE guards remain authoritative.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/staff/__tests__/role-order.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/staff/role-order.ts src/lib/staff/__tests__/role-order.test.ts
git commit -m "feat(roles): validate full role reordering"
```

---

### Task 4: Owner-only reorder API

**Files:**
- Create: `src/app/api/staff/roles/reorder/route.ts`
- Create: `src/app/api/staff/roles/reorder/__tests__/route.test.ts`
- Modify: `src/lib/logs.ts`

**Interfaces:**
- Consumes: `validateRoleOrder`, `listStaffRoles`, existing owner gate pattern from `src/app/api/staff/roles/[id]/route.ts`.
- Produces: `POST(request: Request)` expecting `{ orderedIds: string[] }`; success `200 { ok: true }`; errors `400 { error }`, `404 { error: "not_found" }`, `503 { error: "db_not_configured" }`.

- [ ] **Step 1: Write failing route tests**

Assert:
- non-owner session returns `404 not_found` and no DB update;
- valid order updates `sort_order` sequentially and logs `staff.role.reorder`;
- validator errors return their exact error string with `400`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/app/api/staff/roles/reorder/__tests__/route.test.ts`
Expected: FAIL because the route does not exist.

- [ ] **Step 3: Implement the route**

- Copy the owner gate from `src/app/api/staff/roles/[id]/route.ts`.
- Parse `{ orderedIds }`; pass it directly to `validateRoleOrder`.
- On success, update each role with `db.from("staff_roles").update({ sort_order: index }).eq("id", id)`. If any update fails, best-effort restore already-updated roles from their original `sort_order`, then return `400 { error: error.message }`.
- Log `staff.role.reorder` with details `{ count: orderedIds.length }`.
- Add `"staff.role.reorder": "Reordered roles"` to `ACTION_LABELS` in `src/lib/logs.ts`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/app/api/staff/roles/reorder/__tests__/route.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/staff/roles/reorder/route.ts src/app/api/staff/roles/reorder/__tests__/route.test.ts src/lib/logs.ts
git commit -m "feat(roles): add owner-only role reorder endpoint"
```

---

### Task 5: Reorder controls in RolesManager

**Files:**
- Modify: `src/components/RolesManager.tsx`
- Modify: `src/components/__tests__/roles-manager.test.tsx`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: `POST /api/staff/roles/reorder` from Task 4.
- Produces: `RoleRow.sort_order: number`; `moveRole(index: number, delta: -1 | 1)` posts the full new ID permutation.

- [ ] **Step 1: Write failing UI test**

```ts
it("moves a role down through the reorder endpoint", async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
  vi.stubGlobal("fetch", fetchMock);
  render(<RolesManager initialRoles={roles} />);

  fireEvent.click(screen.getByRole("button", { name: "Move Admin down" }));

  await waitFor(() => {
    const call = fetchMock.mock.calls.find(([url]) => url === "/api/staff/roles/reorder");
    expect(call).toBeDefined();
    expect(JSON.parse(call![1].body)).toEqual({ orderedIds: ["owner", "user", "admin"] });
  });
});
```

Also assert `Move Owner up` and `Move Owner down` are disabled.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/components/__tests__/roles-manager.test.tsx`
Expected: FAIL because controls do not exist.

- [ ] **Step 3: Implement controls**

- Add `sort_order` to `RoleRow`.
- Render a `.cc-role-order` group inside each `.cc-role-row` with two buttons:
  - names exactly `Move ${r.name} up` and `Move ${r.name} down`;
  - `disabled` for Owner (`r.locked || r.name === "Owner"`) or boundary index;
  - `aria-label` equal to the button name.
- `moveRole(index, delta)` clones `roles`, swaps the two entries, posts `orderedIds`, and calls existing `refresh()` on success; display validator error messages from a small map.
- Prevent the reorder buttons from selecting the role by calling `event.stopPropagation()`.
- Add CSS near the existing `.cc-role-row` styles for `.cc-role-order` and `.cc-role-move`, including clear disabled opacity and focus-visible support.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/components/__tests__/roles-manager.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/RolesManager.tsx src/components/__tests__/roles-manager.test.tsx src/app/globals.css
git commit -m "feat(roles): add accessible role ordering controls"
```

---

### Task 6: Append new and imported roles

**Files:**
- Modify: `src/app/api/staff/roles/route.ts`
- Modify: `src/app/api/staff/roles/import-discord/route.ts`
- Create/modify route helper tests beside those route files.

**Interfaces:**
- Consumes: `sort_order` column.
- Produces: new roles receive `max(sort_order) + 1`; imported roles receive increasing positions after the max, sorted by descending Discord `position`.

- [ ] **Step 1: Write failing tests**

Assert:
- POST create insert body includes `sort_order: 8` when current max is `7`;
- import with Discord roles of positions `20` and `30` inserts them in that order with `sort_order` `8` and `9`, not by request order.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/app/api/staff/roles`
Expected: FAIL because inserts omit `sort_order`.

- [ ] **Step 3: Implement append behavior**

In `src/app/api/staff/roles/route.ts`:
- Before insert, select `sort_order` from `staff_roles`, compute `next = max + 1` (default `0` when empty), and include `sort_order: next` in the insert.

In `src/app/api/staff/roles/import-discord/route.ts`:
- After resolving selected Discord roles, sort with `(a, b) => b.position - a.position || a.name.localeCompare(b.name)` before filtering existing names.
- Select current max `sort_order`, then map each `toInsert` with `sort_order: next + index`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/app/api/staff/roles`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/staff/roles/route.ts src/app/api/staff/roles/import-discord/route.ts
git commit -m "feat(roles): append new roles to the custom order"
```

---

### Task 7: Documentation

**Files:**
- Modify: `README.md`
- Modify: `CHANGELOG.md`
- Modify: `src/components/DocsContent.tsx` (User guide and Developer docs views)

- [ ] **Step 1: Update docs**

Add a 2026-12-21 changelog entry for customizable role order. In the User guide, explain up/down buttons and that Owner stays first. In Developer docs, name `staff_roles.sort_order`, the backfill source (Discord position descending, built-ins last), and `POST /api/staff/roles/reorder`. Mention in `README.md` key features.

- [ ] **Step 2: Run required checks**

Run: `npx tsc --noEmit`, `npx eslint --max-warnings=0`, `npm run test`, `npm run build`.
Expected: all pass.

- [ ] **Step 3: Commit**

```bash
git add README.md CHANGELOG.md src/components/DocsContent.tsx
git commit -m "docs: document customizable role order"
```
