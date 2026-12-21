# Site Customise Save Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Site Customise saves section-scoped, visibly update the site chrome immediately, and report normalization changes instead of silently showing "Saved." while nothing appears to happen.

**Architecture:** Add an explicit section contract to the normalization layer, make the PATCH route read the current row and write only that section's columns, return warnings/normalized values, and call `router.refresh()` after a successful save so the server-rendered provider and header reload. Add an `updated_at` trigger so DB saves are observable.

**Tech Stack:** Next.js 16.5.1 App Router route handlers, React 19.3.1, TypeScript, Supabase service-role client, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-21-apply-center-roles-and-transitions-design.md`

## Global Constraints

- Deploy only `root@5.175.245.13:/opt/phoenix-rp`; restart only `phoenix-rp.service`; never touch PM2 `site`/`bot`/`tunnel` or `phoenixrp.online`.
- Required checks before deploy: `npx tsc --noEmit`, `npx eslint --max-warnings=0`, `npm run test`, `npm run build`.
- Public site data stays DB-driven via `site_settings`; no hardcoded public data except fixed legal footer structure.
- `/staff/*` and staff APIs return `404` for non-logged-in/non-staff users.
- Locked owner Discord ID remains `985444871722631199`; Owner always has all permissions.
- Maintenance toggle stays dev/server-only via `SITE_MAINTENANCE=1|0`; never send `maintenance_enabled` from the UI.
- Read `node_modules/next/dist/docs/` before coding, per `AGENTS.md`.
- Update `README.md`, `CHANGELOG.md`, in-site docs, `/privacy`, and `/terms` when behavior/data changes.

## Review Focus

- Unsafe or empty nav link: must be dropped with a visible warning, not silently stored or silently replaced.
- Cleared nav list: must warn that defaults were restored instead of claiming a clean save.
- Current-row read failure: must fail the save instead of overwriting untouched sections with defaults.
- Literal `null` JSON body: must return `400 invalid_body`, not a 500.
- Successful nav save: must refresh the server-rendered site config so the header/nav changes without a manual reload; pinned by the manager test.

---

### Task 1: Section-scoped normalization contract

**Files:**
- Modify: `src/lib/site-customization.ts`
- Test: `src/lib/__tests__/site-customization.test.ts`

**Interfaces:**
- Consumes: existing `SiteCustomizationValues`, `SiteCustomizationInput`, `normalizeSiteCustomization(input, fallback)`.
- Produces:
  - `export const SITE_CUSTOMIZATION_SECTIONS = ["maintenance", "nav", "context", "landing", "tour"] as const`
  - `export type SiteCustomizationSection = (typeof SITE_CUSTOMIZATION_SECTIONS)[number]`
  - `export const SECTION_VALUE_KEYS: Record<SiteCustomizationSection, readonly (keyof SiteCustomizationValues)[]>`
  - `export const SECTION_DB_COLUMNS: Record<SiteCustomizationSection, Record<keyof SiteCustomizationValues, string>>`
  - `export function normalizeSiteCustomizationSection(section: SiteCustomizationSection, input: SiteCustomizationInput, fallback: SiteCustomizationValues): { values: Partial<SiteCustomizationValues>; warnings: string[] }`

- [ ] **Step 1: Write failing tests for section keys and warnings**

Add to `src/lib/__tests__/site-customization.test.ts`:

```ts
it("maps each section to only its own value keys and DB columns", () => {
  expect(SECTION_VALUE_KEYS.nav).toEqual(["navLinks"]);
  expect(SECTION_DB_COLUMNS.nav).toEqual({ navLinks: "nav_links" });
  expect(SECTION_VALUE_KEYS.landing).not.toContain("tourTitle");
  expect(SECTION_DB_COLUMNS.tour).toEqual({
    tourKicker: "tour_kicker",
    tourTitle: "tour_title",
    tourSubtitle: "tour_subtitle",
    tourItems: "tour_items",
  });
});

it("reports dropped nav links and fallback restoration as warnings", () => {
  const result = normalizeSiteCustomizationSection(
    "nav",
    { navLinks: [{ label: "Apply", href: "/apply" }, { label: "Bad", href: "javascript:alert(1)" }] },
    fallback
  );
  expect(result.values.navLinks).toEqual([{ label: "Apply", href: "/apply", external: false }]);
  expect(result.warnings).toContain("Nav link 2 was skipped: a label and safe URL are required.");

  const cleared = normalizeSiteCustomizationSection("nav", { navLinks: [] }, fallback);
  expect(cleared.values.navLinks).toEqual(DEFAULT_SITE_CONFIG.navLinks);
  expect(cleared.warnings).toContain("Navigation links were reset to defaults because none were valid.");
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/lib/__tests__/site-customization.test.ts`
Expected: FAIL because the new exports do not exist.

- [ ] **Step 3: Implement the section contract**

In `src/lib/site-customization.ts`, keep `normalizeSiteCustomization` unchanged as the full normalizer, then add:
- `SECTION_VALUE_KEYS` with exactly:
  - `maintenance`: `maintenanceTitle`, `maintenanceMessage`, `maintenanceEta`
  - `nav`: `navLinks`
  - `context`: `contextMenuItems`
  - `landing`: `heroLineOne`, `heroLineTwo`, `heroLead`, `aboutKicker`, `aboutTitle`, `aboutLead`, `aboutText`, `cityKicker`, `cityTitle`, `citySubtitle`, `paths`, `stepsKicker`, `stepsTitle`, `stepsSubtitle`, `steps`
  - `tour`: `tourKicker`, `tourTitle`, `tourSubtitle`, `tourItems`
- `SECTION_DB_COLUMNS` using the snake_case DB names from the existing PATCH route.
- `normalizeSiteCustomizationSection` calling the full normalizer with the supplied fallback, picking only that section's keys, and deriving warnings:
  - nav: `"Nav link ${i + 1} was skipped: a label and safe URL are required."` for each dropped entry; `"Navigation links were reset to defaults because none were valid."` when an input array normalizes to the fallback.
  - context: `"Quick menu item ${i + 1} was skipped: a label and URL/action are required."`; `"Quick menu items were reset to defaults because none were valid."`
  - content lists (`paths`, `steps`, `tourItems`): `"${Label} ${i + 1} was skipped: title and description are required."`; `"${Label}s were reset to defaults because none were valid."` with labels `City path`, `Getting-started step`, `Tour stop`.
  - strings: `"${Field} was reset to the saved value because it was empty."` when a supplied string normalizes back to a non-empty fallback; `"${Field} was shortened to ${max} characters."` when a supplied string exceeds its cap. Use the existing `LANDING_FIELDS` labels from `SiteCustomiseManager.tsx` as the field labels.
- Never emit a warning for omitted keys or for `maintenanceEnabled`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/lib/__tests__/site-customization.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/site-customization.ts src/lib/__tests__/site-customization.test.ts
git commit -m "fix(settings): add section-scoped customization normalization"
```

---

### Task 2: Section-scoped PATCH route and updated_at trigger

**Files:**
- Modify: `src/app/api/staff/site-customization/route.ts`
- Create: `src/app/api/staff/site-customization/__tests__/route.test.ts`
- Create: `supabase/migrations/20261221000000_site_settings_updated_at.sql`
- Modify: `supabase/schema.sql`

**Interfaces:**
- Consumes: `normalizeSiteCustomizationSection`, `SECTION_VALUE_KEYS`, `SECTION_DB_COLUMNS`, `SITE_CUSTOMIZATION_SECTIONS`.
- Produces: `PATCH(request: Request)` response contract:
  - success: `200 { ok: true, warnings: string[], values: Partial<SiteCustomizationValues> }`
  - invalid body/section: `400 { error: "invalid_body" }`
  - current-row read failure: `400 { error: "site_settings_read_failed" }`
  - existing auth errors `404 not_found`, `503 db_not_configured`, and DB update error remain unchanged.

- [ ] **Step 1: Write failing route tests**

```ts
it("updates only the nav column and returns warnings", async () => {
  // Mock getSession -> owner session, getUserAccess -> settings.manage,
  // isOwner -> true, createAdminClient -> db, logEvent -> resolved.
  // db.from("site_settings").select().eq().maybeSingle() -> current row.
  // db.from("site_settings").update().eq() -> { error: null }.
  const res = await PATCH(new Request("http://localhost/api/staff/site-customization", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      section: "nav",
      navLinks: [{ label: "Apply", href: "/apply" }, { label: "Bad", href: "javascript:alert(1)" }],
    }),
  }));

  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ ok: true });
  expect(updateMock).toHaveBeenCalledWith({ nav_links: [{ label: "Apply", href: "/apply", external: false }] });
});

it("rejects literal null JSON without throwing", async () => {
  const res = await PATCH(new Request("http://localhost/api/staff/site-customization", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: "null",
  }));
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_body" });
});

it("fails when the current row cannot be read", async () => {
  // Mock current select -> { data: null, error: { message: "read denied" } }.
  const res = await PATCH(new Request("http://localhost/api/staff/site-customization", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ section: "nav", navLinks: [{ label: "Apply", href: "/apply" }] }),
  }));
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "site_settings_read_failed" });
  expect(updateMock).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/app/api/staff/site-customization/__tests__/route.test.ts`
Expected: FAIL because the route does not accept `section` or return the new contract.

- [ ] **Step 3: Implement the route**

Replace the full-payload rewrite with:
- Keep the existing auth/owner/settings gate unchanged.
- Parse JSON with `(await request.json().catch(() => ({ ...invalid })))`; treat `null`, arrays, and a missing/invalid `section` as `{ error: "invalid_body" }`.
- Read the current row with the existing select list.
- If `currentRes.error`, return `400 site_settings_read_failed`; do not continue with defaults.
- Build the full fallback from the current row exactly as today.
- Call `normalizeSiteCustomizationSection(section, body, fallback)`.
- Build the DB patch from `SECTION_DB_COLUMNS[section]` and only the returned `values`; never include `maintenance_enabled`.
- Return `400 { error: error.message }` if update fails.
- Audit with action `staff.site-customization.update`, details `{ section, warningCount: warnings.length }`, page `/staff/settings`.
- Return `{ ok: true, warnings, values }`.

- [ ] **Step 4: Add the updated_at trigger**

Create `supabase/migrations/20261221000000_site_settings_updated_at.sql`:

```sql
create or replace function public.touch_site_settings_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists site_settings_touch_updated_at on public.site_settings;
create trigger site_settings_touch_updated_at
before update on public.site_settings
for each row execute function public.touch_site_settings_updated_at();
```

Mirror the same function/trigger in `supabase/schema.sql` immediately after the `site_settings` row insert.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run src/app/api/staff/site-customization/__tests__/route.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/api/staff/site-customization/route.ts src/app/api/staff/site-customization/__tests__/route.test.ts supabase/migrations/20261221000000_site_settings_updated_at.sql supabase/schema.sql
git commit -m "fix(settings): write only the saved section and surface warnings"
```

---

### Task 3: Refresh site chrome after save

**Files:**
- Modify: `src/components/SiteCustomiseManager.tsx`
- Modify: `src/components/__tests__/site-customise-manager.test.tsx`
- Modify: `CHANGELOG.md`
- Modify: `src/components/DocsContent.tsx` (User guide and Developer docs views)

**Interfaces:**
- Consumes: `SITE_CUSTOMIZATION_SECTIONS`, `normalizeSiteCustomizationSection` response shape.
- Produces: `payloadFor(section)` returns `{ section, ...sectionFields }`; component calls `useRouter().refresh()` after a successful save.

- [ ] **Step 1: Write failing UI tests**

```ts
it("sends the nav section and refreshes site config after saving", async () => {
  const refresh = vi.fn();
  vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ ok: true, warnings: [], values: { navLinks: [] } }),
  });
  vi.stubGlobal("fetch", fetchMock);

  render(<SiteCustomiseManager site={DEFAULT_SITE_CONFIG} />);
  fireEvent.click(screen.getByRole("button", { name: /taskbar/i }));
  fireEvent.click(screen.getByRole("button", { name: /save this section/i }));

  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  const body = JSON.parse(fetchMock.mock.calls.find(([url]) => url === "/api/staff/site-customization")![1].body);
  expect(body.section).toBe("nav");
  expect(body.navLinks).toBeDefined();
});
```

Also assert that a response with `warnings: ["Nav link 2 was skipped..."]` renders `Saved with changes:` and the warning text.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/components/__tests__/site-customise-manager.test.tsx`
Expected: FAIL because the component does not send `section` or call `refresh`.

- [ ] **Step 3: Implement the UI changes**

In `src/components/SiteCustomiseManager.tsx`:
- Import `useRouter` from `next/navigation` and `SITE_CUSTOMIZATION_SECTIONS`, `type SiteCustomizationSection`.
- Change `SectionKey` to `SiteCustomizationSection`.
- Change `payloadFor` so:
  - `maintenance` returns `{ section: "maintenance", maintenanceTitle, maintenanceMessage, maintenanceEta }`
  - `nav` returns `{ section: "nav", navLinks }`
  - `context` returns `{ section: "context", contextMenu }`
  - `landing` returns `{ section: "landing", ...landing, paths, steps }` but no `tour*` fields
  - `tour` returns `{ section: "tour", tourKicker: landing.tourKicker, tourTitle: landing.tourTitle, tourSubtitle: landing.tourSubtitle, tourItems }`
- Read `{ ok, warnings, error }` from the response; display `Saved.` or `Saved with changes: ${warnings.join(" ")}` for success.
- After a successful response, call `router.refresh()`.
- Keep the existing error mapping for `not_found` and `db_not_configured`.

- [ ] **Step 4: Update docs**

In `CHANGELOG.md`, add a 2026-12-21 entry that settings saves are section-scoped, warnings are visible, and the site chrome refreshes immediately. In `DocsContent.tsx`, explain in the User guide that each section saves independently and in Developer docs that the PATCH body requires `section`, updates only that section's columns, and returns `warnings`/`values`.

- [ ] **Step 5: Run the test to verify it passes**

Run: `npx vitest run src/components/__tests__/site-customise-manager.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/components/SiteCustomiseManager.tsx src/components/__tests__/site-customise-manager.test.tsx CHANGELOG.md src/components/DocsContent.tsx
git commit -m "fix(settings): refresh site config after section saves"
```
