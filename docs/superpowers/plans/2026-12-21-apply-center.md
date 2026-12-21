# Apply Center Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `/apply` as the application hub, `/apply/whitelist` with the exact Season III character application, and a staff Application Center to edit forms, set eligibility, review answers, score against the 100-point rubric, approve/deny, and migrate the 19 historical whitelist rows.

**Architecture:** Store form definitions and submissions in two Supabase tables using the existing service-role client. Keep exact whitelist copy in one TypeScript seed and mirror it in the migration. Gate public submission by Discord login, optional guild-role membership, and one pending application per user. Gate staff pages/APIs with a new `applications.manage` permission; Owner always has it, plus Whitelister and Head Whitelister receive it and `panel.access` by name.

**Tech Stack:** Next.js 16.5.1 App Router, React 19.3.1, Supabase/Postgres, Discord bot API, TypeScript, Vitest + React Testing Library, Python 3 sqlite3 for the one-time SQLite import.

**Spec:** `docs/superpowers/specs/2026-12-21-apply-center-roles-and-transitions-design.md`

## Global Constraints

- Deploy only `root@5.175.245.13:/opt/phoenix-rp`; restart only `phoenix-rp.service`; never touch PM2 `site`/`bot`/`tunnel` or `phoenixrp.online`.
- Required checks before deploy: `npx tsc --noEmit`, `npx eslint --max-warnings=0`, `npm run test`, `npm run build`.
- Public site data stays DB-driven via `site_settings`; application definitions/submissions live only in the new application tables; no hardcoded public application data except the migration seed and fallback seed constant.
- `/staff/*` and staff APIs return `404` for non-logged-in/non-staff users.
- Locked owner ID remains `985444871722631199`; Owner always has all permissions including `applications.manage`.
- Anyone can apply by default: seed `allowed_discord_role_ids = '{}'` for whitelist.
- Review is final; no reopen/switch; only pending applications are unique per form/user.
- No automatic Discord role assignment, channel announcements, or applicant DMs on approval.
- Discord bot token/guild ID remain server-only; never expose values.
- Read `node_modules/next/dist/docs/` before coding, per `AGENTS.md`.
- Update `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, in-site docs, `/privacy`, and `/terms` in the same change.

## Review Focus

- Empty `allowed_discord_role_ids`: any logged-in member can apply; pinned by eligibility test.
- Non-empty role IDs with failed Discord lookup: fail closed with `discord_lookup_failed`; pinned by eligibility test.
- Duplicate pending application: must return `409 already_applied`; pinned by submission-route test.
- Select answer outside configured options or missing required answer: must return `400 invalid_answers`; pinned by validator test.
- Review score above a field's points: must be capped and total recomputed server-side; pinned by review-validator test.

---

### Task 1: Application schema, exact seed, and validators

**Files:**
- Create: `supabase/migrations/20261221000002_application_center.sql`
- Modify: `supabase/schema.sql`
- Create: `src/lib/applications.ts`
- Create: `src/lib/__tests__/applications.test.ts`

**Interfaces:**
- Consumes: exact whitelist fields, bilingual labels, placeholders, options, rubric notes, and points from the spec section `#### Exact source content`.
- Produces:
  - `export type ApplicationFieldType = "textarea" | "select"`
  - `export type ApplicationField = { key: string; labelEn: string; labelAr: string; type: ApplicationFieldType; required: boolean; placeholderEn?: string; placeholderAr?: string; options?: string[]; points: number; rubricEn?: string; rubricAr?: string }`
  - `export type ApplicationForm = { id: string; slug: string; title: string; subtitle: string; introEn: string; introAr: string; fields: ApplicationField[]; active: boolean; allowedDiscordRoleIds: string[]; createdAt: string; updatedAt: string }`
  - `export type ApplicationSubmission = { id: string; formId: string; discordId: string; username: string; answers: Record<string,string>; scores: Record<string,number>; status: "pending" | "approved" | "denied"; totalScore: number | null; reviewerId: string | null; reviewerName: string | null; reviewNote: string | null; createdAt: string; reviewedAt: string | null }`
  - `export const WHITELIST_FORM_SEED: Omit<ApplicationForm, "id" | "createdAt" | "updatedAt">`
  - `export function validateApplicationFields(value: unknown): { ok: true; fields: ApplicationField[] } | { ok: false; error: string }`
  - `export function validateApplicationAnswers(form: ApplicationForm, value: unknown): { ok: true; answers: Record<string,string> } | { ok: false; error: string }`
  - `export function validateReviewInput(form: ApplicationForm, value: unknown): { ok: true; status: "approved" | "denied"; scores: Record<string,number>; reviewNote: string | null; totalScore: number } | { ok: false; error: string }`
  - `export function calculateTotalScore(fields: ApplicationField[], scores: Record<string, unknown>): number`
  - `export function displayFieldLabel(field: ApplicationField | undefined, key: string): string`

- [ ] **Step 1: Write failing validator tests**

```ts
it("seeds the exact 12 whitelist fields with a 100-point total", () => {
  expect(WHITELIST_FORM_SEED.slug).toBe("whitelist");
  expect(WHITELIST_FORM_SEED.fields).toHaveLength(12);
  expect(WHITELIST_FORM_SEED.fields.map((f) => f.points)).toEqual([5,10,8,12,12,5,12,10,8,0,18,0]);
  expect(calculateTotalScore(WHITELIST_FORM_SEED.fields, {})).toBe(100);
});

it("rejects missing required answers and invalid select options", () => {
  const form = { ...WHITELIST_FORM_SEED, id: "f", createdAt: "", updatedAt: "" } as ApplicationForm;
  expect(validateApplicationAnswers(form, {})).toEqual({ ok: false, error: "invalid_answers" });
  const bad = Object.fromEntries(form.fields.map((f) => [f.key, f.type === "select" ? "No thanks" : "answer"]));
  expect(validateApplicationAnswers(form, bad)).toEqual({ ok: false, error: "invalid_answers" });
});

it("caps review scores at each field's points", () => {
  const form = { ...WHITELIST_FORM_SEED, id: "f", createdAt: "", updatedAt: "" } as ApplicationForm;
  const result = validateReviewInput(form, {
    status: "approved",
    scores: { fullNameAgeOccupation: 99, birthChildhood: 10 },
  });
  expect(result).toMatchObject({ ok: true, totalScore: 15 });
  if (result.ok) expect(result.scores.fullNameAgeOccupation).toBe(5);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/__tests__/applications.test.ts`
Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement the schema and seed**

Migration `20261221000002_application_center.sql`:
- `create table if not exists public.application_forms (...)` with exactly the columns from the spec.
- `create table if not exists public.application_submissions (...)` with exactly the columns from the spec, status check, partial unique pending index, and `(form_id, status, created_at desc)` index.
- `alter table ... enable row level security` on both tables; no anon policies.
- `grant select, insert, update, delete on both tables to service_role`.
- Seed one row with `slug = 'whitelist'`, `title = 'Character Application'`, `subtitle = 'Season III — Project Eclipse character application.'`, exact intro copy, `active = true`, `allowed_discord_role_ids = '{}'`, and `fields` copied verbatim from the spec's exact field table and rubric notes. Use `on conflict (slug) do nothing`.
- Mirror both tables/indexes/seed in `supabase/schema.sql`.

In `src/lib/applications.ts`:
- Define the types/signatures exactly as above.
- `WHITELIST_FORM_SEED` must match the migration seed field-for-field.
- `validateApplicationFields` requires unique non-empty `key`, non-empty `labelEn`/`labelAr`, allowed type, `required` boolean, numeric `points >= 0`, string options for select, and caps arrays at 50 fields / 20 options / 500 chars each.
- `validateApplicationAnswers` trims all values to 5000 chars, requires every `required` field, checks select values against options, keeps only known field keys, and returns `invalid_answers` on any failure.
- `validateReviewInput` accepts only `approved`/`denied`, caps each score to `[0, field.points]`, ignores unknown score keys, trims `reviewNote` to 2000 chars, and computes `totalScore` with `calculateTotalScore`.
- `displayFieldLabel` falls back to the stored key with camelCase spaced.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/__tests__/applications.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261221000002_application_center.sql supabase/schema.sql src/lib/applications.ts src/lib/__tests__/applications.test.ts
git commit -m "feat(applications): add form schema, seed, and validators"
```

---

### Task 2: Application database helpers

**Files:**
- Create: `src/lib/applications-db.ts`
- Create: `src/lib/__tests__/applications-db.test.ts`

**Interfaces:**
- Consumes: application types from Task 1 and `createAdminClient`.
- Produces:
  - `export type ApplicationDb = NonNullable<ReturnType<typeof createAdminClient>>`
  - `listForms(db: ApplicationDb, activeOnly?: boolean): Promise<ApplicationForm[]>`
  - `getFormBySlug(db: ApplicationDb, slug: string, activeOnly?: boolean): Promise<ApplicationForm | null>`
  - `createForm(db: ApplicationDb, input: { slug: string; title: string; subtitle?: string; introEn?: string; introAr?: string }): Promise<ApplicationForm | null>`
  - `updateForm(db: ApplicationDb, slug: string, patch: Partial<Pick<ApplicationForm, "title" | "subtitle" | "introEn" | "introAr" | "fields" | "active" | "allowedDiscordRoleIds">>): Promise<ApplicationForm | null>`
  - `hasPendingSubmission(db: ApplicationDb, formId: string, discordId: string): Promise<boolean>`
  - `insertSubmission(db: ApplicationDb, input: { formId: string; discordId: string; username: string; answers: Record<string,string> }): Promise<ApplicationSubmission | null>`
  - `listSubmissions(db: ApplicationDb, formId: string, status?: "pending" | "approved" | "denied"): Promise<ApplicationSubmission[]>`
  - `getSubmission(db: ApplicationDb, id: string): Promise<ApplicationSubmission | null>`
  - `updateSubmissionReview(db: ApplicationDb, id: string, patch: { status: "approved" | "denied"; scores: Record<string,number>; totalScore: number; reviewerId: string; reviewerName: string; reviewNote: string | null }): Promise<ApplicationSubmission | null>`
  - `listFormCounts(db: ApplicationDb): Promise<Record<string, { pending: number; approved: number; denied: number }>>`

- [ ] **Step 1: Write failing tests**

Mock a minimal Supabase query object and assert:
- `getFormBySlug` maps snake_case `allowed_discord_role_ids` to `allowedDiscordRoleIds` and returns `null` when no row;
- `hasPendingSubmission` uses `eq("status", "pending")`;
- `updateSubmissionReview` writes `reviewed_at` as an ISO timestamp and all review fields.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/__tests__/applications-db.test.ts`
Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement the helpers**

Use the existing service-role client call style from `src/lib/staff/roles.ts`: `.select(...)`, `.eq(...)`, `.order(...)`, `.maybeSingle()`, and return `null`/empty on errors. Map every snake_case column to the camelCase types from Task 1. Never expose the DB client outside this module.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/__tests__/applications-db.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/applications-db.ts src/lib/__tests__/applications-db.test.ts
git commit -m "feat(applications): add Supabase application data helpers"
```

---

### Task 3: Discord guild-role eligibility helper

**Files:**
- Create: `src/lib/discord-members.ts`
- Create: `src/lib/__tests__/discord-members.test.ts`

**Interfaces:**
- Consumes: `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID` from server env.
- Produces:
  - `export type MemberRoleLookup = { ok: true; roleIds: string[] } | { ok: false; error: "discord_not_configured" | "discord_request_failed" | "member_not_found" }`
  - `export async function fetchDiscordMemberRoleIds(discordId: string): Promise<MemberRoleLookup>`

- [ ] **Step 1: Write failing tests**

```ts
it("returns guild role IDs for a member", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ roles: ["111", "222"] }),
  }));
  expect(await fetchDiscordMemberRoleIds("123")).toEqual({ ok: true, roleIds: ["111", "222"] });
});

it("fails closed when Discord is unavailable", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  expect(await fetchDiscordMemberRoleIds("123")).toEqual({ ok: false, error: "discord_request_failed" });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/__tests__/discord-members.test.ts`
Expected: FAIL because the helper does not exist.

- [ ] **Step 3: Implement the helper**

- Return `discord_not_configured` if token/guild are missing.
- Fetch `https://discord.com/api/v10/guilds/{guild}/members/{discordId}` with `Authorization: Bot ${token}`, `cache: "no-store"`, `AbortSignal.timeout(8000)`.
- `404` returns `member_not_found`; any other non-OK or thrown error returns `discord_request_failed`.
- Return only string values from `roles`; dedupe them. Never log token, guild ID, or full URLs.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/__tests__/discord-members.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/discord-members.ts src/lib/__tests__/discord-members.test.ts
git commit -m "feat(applications): add Discord member role lookup"
```

---

### Task 4: Apply eligibility and public submission API

**Files:**
- Create: `src/lib/applications-access.ts`
- Create: `src/lib/__tests__/applications-access.test.ts`
- Create: `src/app/api/applications/[slug]/submissions/route.ts`
- Create: `src/app/api/applications/[slug]/submissions/__tests__/route.test.ts`

**Interfaces:**
- Consumes: Task 2 helpers and `fetchDiscordMemberRoleIds`.
- Produces:
  - `export type ApplyEligibility = { ok: true } | { ok: false; reason: "login_required" | "ineligible_role" | "already_applied" | "discord_lookup_failed" | "unavailable"; message: string }`
  - `export async function checkApplyEligibility(db: ApplicationDb, form: ApplicationForm | null, session: { userId: string } | null): Promise<ApplyEligibility>`
  - `POST` response codes: `201 { ok: true, id }`, `400 invalid_answers`, `401 login_required`, `403 ineligible_role`, `409 already_applied`, `502 discord_lookup_failed`, `503 db_not_configured`, `404 not_found`.

- [ ] **Step 1: Write failing tests**

Assert:
- empty `allowedDiscordRoleIds` with a session returns `{ ok: true }` and does not call Discord;
- non-empty IDs with intersecting member roles returns `{ ok: true }`;
- non-intersecting roles returns `ineligible_role`;
- `discord_request_failed` maps to `discord_lookup_failed`;
- pending submission returns `already_applied`;
- POST with invalid answers returns `400 invalid_answers` and no insert.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/__tests__/applications-access.test.ts src/app/api/applications/[slug]/submissions/__tests__/route.test.ts`
Expected: FAIL because modules do not exist.

- [ ] **Step 3: Implement eligibility and POST**

`checkApplyEligibility` order:
1. `form` null/inactive → `unavailable`.
2. no session → `login_required`.
3. `hasPendingSubmission` → `already_applied`.
4. allowed roles empty → `{ ok: true }`.
5. otherwise call `fetchDiscordMemberRoleIds`; fail closed on any error; require an intersection.

POST route:
- Reuse `getSession()` and `checkApplyEligibility`.
- Resolve `{ slug }` from the Next 16 `params: Promise<{ slug: string }>`.
- Validate body with `validateApplicationAnswers`.
- Insert via `insertSubmission`; on unique violation return `409 already_applied`.
- Audit `application.submit` with details `{ slug, formId }` using `logEvent`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/__tests__/applications-access.test.ts src/app/api/applications/[slug]/submissions/__tests__/route.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/applications-access.ts src/lib/__tests__/applications-access.test.ts src/app/api/applications/[slug]/submissions/route.ts src/app/api/applications/[slug]/submissions/__tests__/route.test.ts
git commit -m "feat(applications): add public whitelist submission flow"
```

---

### Task 5: Public Apply Center pages

**Files:**
- Create: `src/app/apply/page.tsx`
- Create: `src/app/apply/whitelist/page.tsx`
- Create: `src/components/ApplicationForm.tsx`
- Create: `src/components/__tests__/application-form.test.tsx`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: `listForms`, `getFormBySlug`, `checkApplyEligibility`, `POST /api/applications/[slug]/submissions`.
- Produces: `/apply` hub and `/apply/whitelist` form.

- [ ] **Step 1: Write failing component test**

```tsx
it("renders bilingual whitelist questions and a blocked login state", () => {
  render(<ApplicationForm form={whitelistForm} eligibility={{ ok: false, reason: "login_required", message: "Log in with Discord to apply." }} />);
  expect(screen.getByText(/What is your character's full name/)).toBeInTheDocument();
  expect(screen.getByText(/ما الاسم الكامل لشخصيتك/)).toHaveAttribute("lang", "ar");
  expect(screen.getByRole("link", { name: /login with discord/i })).toHaveAttribute("href", "/api/auth/login");
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/components/__tests__/application-form.test.tsx`
Expected: FAIL because the component does not exist.

- [ ] **Step 3: Implement pages and component**

- `/apply`: load active forms with `createAdminClient()`; render cards with title, subtitle, and link to `/apply/${slug}`. EmptyDB state says applications are unavailable.
- `/apply/whitelist`: load whitelist form and session, call `checkApplyEligibility`, pass form + eligibility + username to `ApplicationForm`.
- `ApplicationForm` client component:
  - Render exact intro copy, section headings, all 12 fields in seed order, Arabic labels with `lang="ar" dir="rtl"`, select options including the exact three `projectEclipse` options and `I confirm / أؤكد`.
  - Render login/install/duplicate/ineligible states as themed messages instead of an empty form.
  - Submit via `fetch("/api/applications/whitelist/submissions", { method: "POST" })`; show success or the server message.
  - Disable submit while busy; keep entered answers on failure.
- Add CSS near other card/form styles for application intro, bilingual labels, question cards, footer branding, and state panels. Reuse existing `.card`, `.btn`, `.cc-field`, `.cc-input`, `.panel-muted` classes where possible; add only focused `.app-*` rules.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/components/__tests__/application-form.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/apply/page.tsx src/app/apply/whitelist/page.tsx src/components/ApplicationForm.tsx src/components/__tests__/application-form.test.tsx src/app/globals.css
git commit -m "feat(applications): add public apply center"
```

---

### Task 6: applications.manage permission and staff API gates

**Files:**
- Modify: `src/lib/staff/constants.ts`
- Modify: `src/lib/staff/roles.ts`
- Modify: `src/lib/__tests__/staff-roles.test.ts`
- Create: `supabase/migrations/20261221000003_application_permissions.sql`
- Modify: `supabase/schema.sql`
- Create: `src/lib/staff/application-access.ts`
- Create: `src/lib/staff/__tests__/application-access.test.ts`

**Interfaces:**
- Consumes: existing owner gate in `src/lib/staff/access.ts`.
- Produces:
  - `PERMISSIONS.APPLICATIONS_MANAGE = "applications.manage"`
  - `PERMISSION_LABELS["applications.manage"] = "Manage applications"`
  - `requireApplicationManage(request: Request): Promise<{ ok: true; session: SessionData; userAgent: string } | { ok: false; response: NextResponse }>`

- [ ] **Step 1: Write failing tests**

- Update `src/lib/__tests__/staff-roles.test.ts` expected owner permissions to include `"applications.manage"`.
- Add tests that `requireApplicationManage` returns `404` for no session, no `panel.access`, or missing `applications.manage`, and passes for owner.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/__tests__/staff-roles.test.ts src/lib/staff/__tests__/application-access.test.ts`
Expected: FAIL because the permission and helper do not exist.

- [ ] **Step 3: Implement permission and migration**

- Add `APPLICATIONS_MANAGE` to `PERMISSIONS`, `PERMISSION_LABELS`, and owner fallback permissions in `withDefaultRoles`.
- `Object.values(PERMISSIONS)` automatically includes it in owner runtime permissions.
- Migration:
  - Insert `applications.manage` into `staff_role_permissions` for `Owner`.
  - Insert both `panel.access` and `applications.manage` for roles whose `name = 'Whitelister'` or `name ILIKE '%Head Whitelister%'`.
  - Use `on conflict do nothing`. Do not grant to Admin.
- Mirror seeds in `supabase/schema.sql`.
- `requireApplicationManage` uses `getSession`, `getUserAccess`, and returns `NextResponse.json({ error: "not_found" }, { status: 404 })` on any failure.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/__tests__/staff-roles.test.ts src/lib/staff/__tests__/application-access.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/staff/constants.ts src/lib/staff/roles.ts src/lib/__tests__/staff-roles.test.ts supabase/migrations/20261221000003_application_permissions.sql supabase/schema.sql src/lib/staff/application-access.ts src/lib/staff/__tests__/application-access.test.ts
git commit -m "feat(applications): add applications.manage permission"
```

---

### Task 7: Staff Application Center APIs

**Files:**
- Create: `src/app/api/staff/applications/route.ts`
- Create: `src/app/api/staff/applications/[slug]/route.ts`
- Create: `src/app/api/staff/applications/[slug]/submissions/route.ts`
- Create: `src/app/api/staff/applications/[slug]/submissions/[id]/route.ts`
- Create: `src/app/api/staff/applications/__tests__/routes.test.ts`
- Modify: `src/lib/logs.ts`

**Interfaces:**
- Consumes: `requireApplicationManage`, task 2 helpers, validators from Task 1.
- Produces:
  - `GET /api/staff/applications` → `{ forms: ApplicationForm[], counts: Record<string, {pending,approved,denied}> }`
  - `POST /api/staff/applications` body `{ slug, title, subtitle?, introEn?, introAr? }` → `201 { ok: true, slug }`
  - `PATCH /api/staff/applications/[slug]` body `Partial<ApplicationForm editable fields>` → `200 { ok: true }`
  - `GET /api/staff/applications/[slug]/submissions?status=...` → `{ submissions: ApplicationSubmission[] }`
  - `GET /api/staff/applications/[slug]/submissions/[id]` → `{ submission, form }`
  - `PATCH /api/staff/applications/[slug]/submissions/[id]` body from `validateReviewInput` → `200 { ok: true }`
  - Errors: `400 invalid_fields`, `400 invalid_answers`, `404 not_found`, `409 already_reviewed`, `503 db_not_configured`.

- [ ] **Step 1: Write failing route tests**

Assert:
- unauth `GET /api/staff/applications` returns `404 not_found`;
- PATCH form validates fields via `validateApplicationFields`;
- PATCH review on already-reviewed row returns `409 already_reviewed`;
- valid review writes `status`, capped `scores`, `total_score`, reviewer info, note, and `reviewed_at`;
- audit actions `staff.application.create`, `staff.application.form.update`, `staff.application.approve`, `staff.application.deny`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/app/api/staff/applications/__tests__/routes.test.ts`
Expected: FAIL because routes do not exist.

- [ ] **Step 3: Implement staff APIs**

- Every handler starts with `requireApplicationManage(request)`.
- Validate slug with `/^[a-z0-9]+(?:-[a-z0-9]+)*$/`.
- Form PATCH validates `fields` and `allowedDiscordRoleIds` (array of strings, max 50) before writing.
- Review PATCH loads the submission; if `status !== "pending"`, return `409 already_reviewed`; then call `validateReviewInput`, `updateSubmissionReview`, and `logEvent`.
- Add human labels for all four audit actions in `src/lib/logs.ts`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/app/api/staff/applications/__tests__/routes.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/staff/applications src/lib/logs.ts
git commit -m "feat(applications): add staff application APIs"
```

---

### Task 8: Staff Application Center UI and console shortcut

**Files:**
- Create: `src/app/staff/applications/page.tsx`
- Create: `src/app/staff/applications/[slug]/page.tsx`
- Create: `src/components/ApplicationsManager.tsx`
- Create: `src/components/ApplicationFormEditor.tsx`
- Create: `src/components/ApplicationReview.tsx`
- Create: `src/components/__tests__/application-form-editor.test.tsx`
- Create: `src/components/__tests__/application-review.test.tsx`
- Modify: `src/app/staff/page.tsx`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: Task 7 APIs and Discord roles passed from server pages via `fetchDiscordRoles()`.
- Produces: `/staff/applications` overview and `/staff/applications/[slug]` with Questions/Submissions tabs.

- [ ] **Step 1: Write failing component tests**

- Editor test: adding a field creates a row with key/label/points inputs and `applications.manage` save posts `fields` and `allowedDiscordRoleIds`.
- Review test: entering `99` points for a 5-point field renders capped `5`, total `15`, and Approve posts `{ status: "approved", scores, totalScore, reviewNote }`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/components/__tests__/application-form-editor.test.tsx src/components/__tests__/application-review.test.tsx`
Expected: FAIL because components do not exist.

- [ ] **Step 3: Implement pages and components**

- Both staff pages use `getSession`, `getUserAccess`, and `applications.manage`; non-staff calls `notFound()`.
- `/staff/applications` shows form cards with pending/approved/denied counts and a create-form dialog that POSTs a slug/title.
- `/staff/applications/[slug]` loads form, submissions, Discord roles, and renders `ApplicationsManager` with tabs:
  - **Questions**: `ApplicationFormEditor` edits title/subtitle/intro, active flag, eligible Discord role checkboxes, and field rows with key, English/Arabic labels, placeholders, type, required, options, points, rubric text, add/remove/reorder, and a visible total points summary.
  - **Submissions**: `ApplicationReview` filters by status, lists submissions, opens detail with every answer and rubric note, score inputs capped at field points, total score, review note, and Approve/Deny buttons. Missing fields fall back to `displayFieldLabel(undefined, key)`.
- Add a `Link` module card on `/staff/page.tsx` when `access.permissions.includes("applications.manage")`: title `Application Center`, description `Edit applications, check answers, and review scores.`, linking to `/staff/applications`.
- Add focused `.app-admin-*` CSS using existing card/button/form tokens; use `lang="ar" dir="rtl"` in review answers too.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/components/__tests__/application-form-editor.test.tsx src/components/__tests__/application-review.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/staff/applications src/components/ApplicationsManager.tsx src/components/ApplicationFormEditor.tsx src/components/ApplicationReview.tsx src/components/__tests__/application-form-editor.test.tsx src/components/__tests__/application-review.test.tsx src/app/staff/page.tsx src/app/globals.css
git commit -m "feat(applications): add staff application center"
```

---

### Task 9: One-time historical whitelist import

**Files:**
- Create: `scripts/import-whitelist-applications.py`

**Interfaces:**
- Consumes: `/var/www/phoenix-site/data/tickets.db` table `applications_whitelist` and the seeded `whitelist` form in Supabase.
- Produces: a one-time idempotent script that inserts historical rows without secrets.

- [ ] **Step 1: Write the script**

Requirements:
- Read env `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`; optional `SOURCE_DB` defaults to `/var/www/phoenix-site/data/tickets.db`; optional `FORM_SLUG` defaults to `whitelist`.
- Support `--dry-run`: print source count, target count, and would-insert count only.
- Read SQLite columns `id`, `discordId`, `username`, `formData`, `status`, `reviewerId`, `reviewerName`, `reviewNote`, `createdAt`, `reviewedAt`.
- Convert `formData` from JSON string to object; seed `scores = {}`, `total_score = null`.
- Convert timestamps `YYYY-MM-DD HH:MM:SS` to ISO `YYYY-MM-DDTHH:MM:SSZ`.
- Fetch the form ID by slug through PostgREST with service-role headers.
- Idempotency key: skip if a submission already exists with the same `form_id`, `discord_id`, and `created_at`.
- Insert rows in batches with service-role headers; print inserted/skipped counts; never print tokens, keys, or full answer bodies.

- [ ] **Step 2: Verify with dry run on the server after deploy**

Run on `root@5.175.245.13` from `/opt/phoenix-rp`:

```bash
set -a; source .env.local; set +a
python3 scripts/import-whitelist-applications.py --dry-run
```

Expected: source count `19`, would-insert count `19` before the real run, then `0` after the real run.

- [ ] **Step 3: Run the real import once**

```bash
set -a; source .env.local; set +a
python3 scripts/import-whitelist-applications.py
```

Expected: inserted `19`, skipped `0` on first run; inserted `0`, skipped `19` on a repeat.

- [ ] **Step 4: Commit**

```bash
git add scripts/import-whitelist-applications.py
git commit -m "feat(applications): add historical whitelist import script"
```

---

### Task 10: Documentation and final verification

**Files:**
- Modify: `README.md`
- Modify: `CONTRIBUTING.md`
- Modify: `CHANGELOG.md`
- Modify: `src/components/DocsContent.tsx` (both User guide and Developer docs views)
- Modify: `src/app/privacy/page.tsx`
- Modify: `src/app/terms/page.tsx`
- Modify: `docs/DEVELOPER_GUIDE.md`

- [ ] **Step 1: Update docs**

- User guide: `/apply`, `/apply/whitelist`, login requirement, whitelist questions, 100-point rubric, no automatic Discord role on approval.
- Developer docs: table names, field shape, `applications.manage`, service-role access, Discord role gate, review finality, import script path.
- `README.md`: key features and setup note for applying migrations.
- `CONTRIBUTING.md`: mention migrations and validation tests for application fields/answers/scores.
- `/privacy`: disclose storing Discord ID, username, application answers, reviewer name/ID/note, scores, timestamps; state no announcements/DMs and no automatic role assignment.
- `/terms`: reapplication allowed because only pending submissions are unique; review decisions are final; false character information can be denied.
- `CHANGELOG.md`: 2026-12-21 Apply Center entry.
- `DEVELOPER_GUIDE.md`: migration order and one-time import command.

- [ ] **Step 2: Run required checks**

Run in order:
- `npx tsc --noEmit`
- `npx eslint --max-warnings=0`
- `npm run test`
- `npm run build`

Expected: all pass.

- [ ] **Step 3: Commit**

```bash
git add README.md CONTRIBUTING.md CHANGELOG.md src/components/DocsContent.tsx src/app/privacy/page.tsx src/app/terms/page.tsx docs/DEVELOPER_GUIDE.md
git commit -m "docs: document the application center"
```

---

### Task 11: Controlled deploy and smoke

**Files:** none; deployment only.

- [ ] **Step 1: Sync and rebuild only the main app**

On the server, sync the local commit to `/opt/phoenix-rp`, install/build there as previously done, then restart only `phoenix-rp.service`. Do not touch PM2 `site`/`bot`/`tunnel` or `phoenixrp.online`.

- [ ] **Step 2: Apply migrations and run the import**

Apply `supabase` migrations in order, then run Task 9 dry-run and real import.

- [ ] **Step 3: Smoke test**

Expected:
- `/` → `200`
- `/apply` → `200` and lists Whitelist
- `/apply/whitelist` → `200` with login/ready state
- `/staff` → `404` unauth
- `/staff/applications` → `404` unauth
- `GET /api/staff/applications` → `404 unauth` with `{"error":"not_found"}`
- owner session → staff applications page shows Questions/Submissions and console shortcut
- service `phoenix-rp.service` is `active`
