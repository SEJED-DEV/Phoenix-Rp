# Apply Center, role order, transitions, and Site Customise save design

Date: 2026-12-21

## Intent and why

The public site needs an application center that can grow beyond one form. The first form is the Season III whitelist character application, copied from the existing site at `/var/www/phoenix-site`. Staff need to review answers with a 100-point rubric, edit the form, add future forms, and gate who may apply. The staff role manager also needs a persistent, editable role order that starts from the Discord guild hierarchy. Route changes need visible motion, and Site Customise saves need to update the UI immediately and never silently discard an edit.

## Goals

- Add `/apply` as the application hub and `/apply/whitelist` as the only active application.
- Copy the whitelist questions, bilingual labels, options, and 100-point scoring rubric exactly.
- Make form fields, points, active state, and eligible Discord roles editable in a staff Application Center.
- Add a staff Application Center with a queue, answer detail, per-question scoring, notes, approve/deny, and a shortcut from the staff console.
- Add an `applications.manage` permission. Owner always has it; initially also grant it to the Whitelister and Head Whitelister staff roles.
- Add persistent role ordering seeded from Discord role positions, starting with Owner first and built-in Admin/User last.
- Add page-swap animation that respects reduced motion.
- Make Site Customise saves section-scoped, refresh visible UI after save, and report dropped/invalid values.
- Update README, CONTRIBUTING, CHANGELOG, in-site docs, privacy, and terms.

## Non-goals

- No automatic Discord role assignment on approval; staff still assign the community role manually, as on the old site.
- No Discord channel announcements or applicant DMs in this pass; use existing audit/in-app notification paths.
- No status workflow beyond `pending`, `approved`, and `denied`; review is final.
- No blacklist check in this pass; ineligible and already-applied states are enough.
- No importing other application types from the old site; only whitelist is in scope.
- No breaking changes to public site settings, maintenance behavior, or existing staff permissions.

## Constraints and invariants

- Deploy only `root@5.175.245.13:/opt/phoenix-rp`; restart only `phoenix-rp.service`.
- Public site data stays in `site_settings`; application definitions and submissions live in new Supabase tables.
- `/staff/*` and staff APIs return `404` for unauthenticated/non-staff users; role APIs stay owner-only.
- Locked owner ID remains `985444871722631199`.
- Owner cannot be edited, renamed, deleted, or moved from the top of the role list.
- User cannot be renamed; protected roles cannot be deleted.
- At least one editable role must keep `panel.access` + `roles.manage`.
- Discord bot token/guild ID remain server-only.
- Animations must be opacity/filter-only to avoid the previously removed horizontal page shift, and must be disabled under `prefers-reduced-motion`.

## Approaches considered

### Application storage

1. **Generic Supabase form config + submissions (chosen).** `application_forms` holds fields, options, points, active state, and eligible role IDs; `application_submissions` holds answers and review state. This supports adding/editing apps in staff UI without cross-service coupling.
2. Hardcode the whitelist form in code and store only submissions. Smaller, but contradicts the requirement to edit existing apps and add new ones.
3. Call the old site's SQLite APIs from the new app. Avoids migration work, but couples the new site to a separate service and leaves staff management split across two apps.

### Role order

1. **`sort_order` column + accessible up/down controls (chosen).** One DB source of truth, seeded from Discord positions, then manually editable.
2. Drag-and-drop only. Nice visually, but harder to make keyboard-accessible and testable.
3. Derive order from Discord on every load. Always current, but removes staff control and breaks when roles are removed.

### Page transitions

1. **React `ViewTransition` in `template.tsx` (chosen).** The App Router template remounts per route, so old/new snapshots can pair. Add custom CSS and reduced-motion overrides.
2. Improve the existing CSS `page-enter` only. Already works, but gives no exit motion.
3. Wrap every page individually. Works, but duplicates work across many files.

### Site Customise save

1. **Patch only fields present in the request, then refresh client config (chosen).** Prevents untouched sections being rewritten from defaults and makes the UI reflect the save.
2. Keep full-payload writes and only improve error strings. Leaves silent fallback and stale UI in place.
3. Add a server action for each section. More files and a larger change than needed.

## Decisions made with the owner

- Anyone can apply by default; eligible Discord roles are configurable per form in Application Center settings.
- `applications.manage` starts with Owner, Whitelister, and Head Whitelister.
- Role order seeding uses Discord guild role position, descending.
- Built-in Owner goes first; built-in Admin and User go last after all imported Discord roles.
- The Site Customise failure was the nav section: the box said “Saved” but nothing visibly changed.

## Builder calls from design review

- Per-question scores live in `application_submissions.scores` as a JSON object keyed by field key. Each score is capped at that field's configured `points`; `total_score` is the sum and is recomputed server-side.
- Blacklist state is out of scope. The apply page handles ineligible roles, duplicate pending submissions, and login required; it does not read a blacklist.
- Eligible roles are Discord guild roles. The settings picker uses the existing Discord role fetch, and submission gating reads the authenticated member's roles from the Discord API with the server bot token. If that lookup fails, the gate fails closed with a clear message.
- The `Whitelister` and `Head Whitelister` staff roles already exist in the live `staff_roles` table; the migration grants them `applications.manage` by name and is a no-op if either is absent.
- Review is final. Approved and denied submissions cannot be reopened or switched; a new application is allowed because only pending submissions are unique.

## Design

### 1. Application Center data model

New Supabase tables, with RLS enabled and service-role access through the existing admin client:

- `application_forms`
  - `id uuid primary key default gen_random_uuid()`
  - `slug text unique not null` (`whitelist` for the first form)
  - `title text not null` (`Character Application`)
  - `subtitle text not null` (`Season III — Project Eclipse character application.`)
  - `intro_en text not null`, `intro_ar text not null`
  - `fields jsonb not null` — ordered array of field definitions
  - `active boolean not null default false`
  - `allowed_discord_role_ids text[] not null default '{}'`
  - `created_at`, `updated_at timestamptz not null default now()`
- `application_submissions`
  - `id uuid primary key default gen_random_uuid()`
  - `form_id uuid not null references application_forms(id) on delete cascade`
  - `discord_id text not null`, `username text not null`
  - `answers jsonb not null`
  - `scores jsonb not null default '{}'` — reviewer score per field key
  - `status text not null default 'pending' check (status in ('pending','approved','denied'))`
  - `total_score numeric(5,2)`
  - `reviewer_id text`, `reviewer_name text`, `review_note text`
  - `created_at`, `reviewed_at timestamptz`
  - partial unique index on `(form_id, discord_id)` where `status = 'pending'`
  - index on `(form_id, status, created_at desc)`

Field definition shape:

```ts
type ApplicationField = {
  key: string;
  labelEn: string;
  labelAr: string;
  type: "textarea" | "select";
  required: boolean;
  placeholderEn?: string;
  placeholderAr?: string;
  options?: string[];
  points: number;
  rubricEn?: string;
  rubricAr?: string;
};
```

Whitelist fields and points, in order:

| Key | Points | English short label |
|---|---:|---|
| `fullNameAgeOccupation` | 5 | Character Information |
| `birthChildhood` | 10 | Childhood |
| `familyRelationships` | 8 | Family & Relationships |
| `lifeEvent` | 12 | Life-Changing Event |
| `beforeLosSantos` | 12 | Arrival in Los Santos |
| `appearanceStyle` | 5 | Physical Appearance |
| `personality` | 12 | Personality |
| `goalsAmbitions` | 10 | Goals & Ambitions |
| `projectEclipse` | 8 | Storyline Connection |
| `projectEclipseDetails` | 0 | Involvement detail (optional follow-up) |
| `rpScenario` | 18 | Roleplay Scenario |
| `finalConfirmation` | 0 | Final confirmation |

The 11 scored items total 100. The optional follow-up and confirmation carry zero points.

#### Exact source content

The canonical field definitions are in `/var/www/phoenix-site/src/lib/applications.data.ts` (`WHITELIST_APPLICATION`). The plan reads that file and the supplied rubric; it does not invent wording.

Page copy:

- English: “Welcome to Tunisian Phoenix RP! Before joining Los Santos, we would like to know a little about your character. Answer the following questions honestly and creatively. Your character does not need to have a complicated past or a connection to the main storyline.”
- Arabic: “مرحباً بك في Tunisian Phoenix RP! قبل دخولك إلى Los Santos، نود التعرف قليلاً على شخصيتك. أجب عن الأسئلة التالية بصدق وإبداع. ليس من الضروري أن يكون لشخصيتك ماضٍ معقد أو ارتباط مباشر بالقصة الرئيسية.”
- Branding: `TUNISIAN PHOENIX RP — SEASON III` and `YOUR CHARACTER. YOUR STORY. YOUR LEGACY.`

Exact fields:

| Key | Points | English label | Arabic label | Placeholder | Options |
|---|---:|---|---|---|---|
| `fullNameAgeOccupation` | 5 | 01. What is your character's full name, age, and occupation? | ما الاسم الكامل لشخصيتك وعمرها ومهنتها؟ | Full name, age, and occupation... | — |
| `birthChildhood` | 10 | 02. Where was your character born, and how was their childhood? | أين وُلدت شخصيتك؟ وكيف كانت طفولتها؟ | Birthplace and childhood... | — |
| `familyRelationships` | 8 | 03. Tell us about your character's family and important relationships. | حدثنا عن عائلة شخصيتك وعلاقاتها بالأشخاص المهمين في حياتها. | Family and important relationships... | — |
| `lifeEvent` | 12 | 04. What is one important event or challenge that changed your character's life? | ما أهم حدث أو تحدٍ مرّت به شخصيتك وغيّر حياتها؟ | An important event or challenge... | — |
| `beforeLosSantos` | 12 | 05. What was your character doing before arriving in Los Santos, and why did they move to the city? | ماذا كانت تفعل شخصيتك قبل وصولها إلى Los Santos؟ ولماذا قررت الانتقال إلى المدينة؟ | Before Los Santos and reason for moving... | — |
| `appearanceStyle` | 5 | 06. Describe your character's physical appearance and clothing style. | صف المظهر الجسدي لشخصيتك وأسلوب ملابسها. | Physical appearance and clothing style... | — |
| `personality` | 12 | 07. How would you describe your character's personality, strengths, weaknesses, and fears? | كيف تصف شخصية الفرد ونقاط قوته وضعفه ومخاوفه؟ | Personality, strengths, weaknesses, and fears... | — |
| `goalsAmbitions` | 10 | 08. What are your character's main goals and ambitions in Los Santos? | ما أهم أهداف وطموحات شخصيتك في Los Santos؟ | Goals and ambitions in Los Santos... | — |
| `projectEclipse` | 8 | 09. Would you like your character to participate in the Season 3 storyline? If yes, how could your character naturally become involved? | هل ترغب في مشاركة شخصيتك في قصة الموسم الثالث؟ إذا كانت الإجابة نعم، كيف يمكن أن تدخل شخصيتك في الأحداث بطريقة طبيعية؟ | — | Yes — نعم / Maybe — ربما / No — لا، أفضل قصتي الخاصة |
| `projectEclipseDetails` | 0 | If yes/maybe, how could your character naturally become involved? | إذا كانت الإجابة نعم أو ربما، كيف يمكن أن تدخل شخصيتك في الأحداث بطريقة طبيعية؟ | Explain how your character could become involved (optional)... | — |
| `rpScenario` | 18 | 10. Imagine your character discovers something strange or suspicious in Los Santos. How would they react, and what would they do? | تخيل أن شخصيتك اكتشفت شيئاً غريباً أو مشبوهاً في Los Santos. كيف ستتصرف؟ وماذا ستفعل؟ | Describe your character's reaction and actions... | — |
| `finalConfirmation` | 0 | Final Confirmation | التأكيد النهائي | — | I confirm / أؤكد |

Final confirmation body: “I confirm that my character is fictional, original, and follows the server's roleplay rules and storyline.” / “أؤكد أن شخصيتي خيالية ومن إبداعي، وأنني سألتزم بقوانين السيرفر والقصة الرئيسية.”

Rubric notes, in order: الاسم والعمر والمهنة واضحين ومناسبين؛ طفولة مفهومة وخلفية واقعية؛ علاقات عائلية واجتماعية منطقية؛ حدث مؤثر يفسر تطور الشخصية؛ سبب منطقي ومقنع للانتقال إلى المدينة؛ وصف واضح ومناسب للشخصية؛ شخصية متوازنة ولها نقاط قوة وضعف؛ أهداف واضحة وقابلة للتحقيق داخل RP؛ إجابة منطقية ومتوافقة مع Lore؛ تفكير منطقي وقدرة على صناعة RP.

#### Historical import

A one-time import script reads `/var/www/phoenix-site/data/tickets.db` (SQLite, WAL) and inserts whitelist rows into `application_submissions`. Source table `applications_whitelist` columns are `id`, `discordId`, `username`, `formData`, `status`, `reviewerId`, `reviewerName`, `reviewNote`, `createdAt`, `reviewedAt`. `formData` is a JSON string keyed by the field names above. The script preserves status, reviewer name/id, note, and timestamps; it seeds `scores` as `{}` and leaves `total_score` null for imported rows. No secrets are copied.

### 2. Public Apply Center

- `/apply` lists active forms as cards. Whitelist is the only active form at launch.
- `/apply/whitelist` renders the configured fields from `application_forms`, including Arabic labels rendered with `lang="ar" dir="rtl"`.
- Requires Discord login. With no eligible roles configured, any logged-in member can apply; otherwise the user's Discord role IDs must intersect `allowed_discord_role_ids`.
- Rejects duplicate pending submissions for the same form and Discord ID.
- Submission API: `POST /api/applications/[slug]/submissions`, validating required fields and select options against the live form config.
- Ineligible, login-required, and already-applied states get clear themed messages rather than a blank form.

### 3. Staff Application Center

New permission key `applications.manage`, added to `PERMISSIONS`, `ALL_PERMISSIONS`, labels, owner defaults, fallback defaults, and the grants migration.

Pages and APIs:

- `/staff/applications` — overview, form cards, queue counts, create form button, shortcut on `/staff`.
- `/staff/applications/[slug]` — tabs for **Questions** and **Submissions**.
- `/api/staff/applications` — list/create forms; validate slug, fields, points, options, and eligible role IDs.
- `/api/staff/applications/[slug]` — update form config and active state.
- `/api/staff/applications/[slug]/submissions` — filtered submission list.
- `/api/staff/applications/[slug]/submissions/[id]` — answers, per-question score entry, total calculation, review note, approve/deny.

Access requires staff session plus `applications.manage`; non-staff/non-owner gets `404`. Review writes are audited with action names such as `staff.application.approve`, `staff.application.deny`, `staff.application.form.update`, and `staff.application.create`.

The questions editor can add, remove, and reorder fields; edit English/Arabic labels and placeholders; change type, required flag, options, points, and rubric text. Points must be non-negative and the form must expose a visible total. Deleting a field that historical submissions use is allowed; stored answers remain, and the review UI falls back to the stored key as a label.

### 4. Role order

- Add `sort_order integer not null default 0` to `staff_roles`; update `supabase/schema.sql` and add a migration.
- Backfill:
  - Owner = `0`.
  - Imported roles ordered by descending Discord position from the live guild, using the Discord role ID recorded in each role's description.
  - Built-in Admin and User last, in that order.
- `listStaffRoles()` orders by `sort_order`, then `name`.
- New owner-only `POST /api/staff/roles/reorder` accepts the full ordered ID list, validates that every role appears exactly once, keeps Owner first, and rejects changes that would break the admin-capability guard.
- `RolesManager` renders up/down controls for each row; Owner's controls are disabled. Create/import append with `max(sort_order) + 1`.
- Add `staff.role.reorder` to the log label map.

### 5. Animations

- Keep `src/app/template.tsx` as the per-route remount point and wrap children in React `ViewTransition` with a named transition such as `page-swap`.
- Add `::view-transition-old(page-swap)` and `::view-transition-new(page-swap)` keyframes in `globals.css`, using opacity and a small blur only.
- Extend the existing reduced-motion block to disable all view-transition pseudo-elements, not just `(root)`.
- Keep the current `page-enter` fallback for browsers without `ViewTransition`.

### 6. Site Customise save fix

- Replace the full 33-column rewrite with section-scoped updates: the client sends only the active section, and the API updates only that section's columns.
- When normalization drops an item or substitutes a fallback, return a warning in the success response so the UI can say “Saved with changes” and list what was dropped.
- Add an `updated_at` trigger for `site_settings` so saves are observable.
- After a successful save, refresh the site config in the React provider so the header/nav and page preview update without a manual reload.
- Preserve the existing owner/settings gate and service-role DB access.

### 7. Documentation and verification

Update in the same change: `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `src/components/DocsContent.tsx` (both user and developer views), `src/app/privacy/page.tsx`, `src/app/terms/page.tsx`, and `docs/DEVELOPER_GUIDE.md`.

Verification before deploy:

- `npx tsc --noEmit`
- `npx eslint --max-warnings=0`
- `npm run test`
- `npm run build`

Smoke after deploy: `/`, `/apply`, `/apply/whitelist`, `/staff`, `/staff/applications`, unauth staff APIs, role reorder owner gate, and animated navigation under normal and reduced motion.

## What is left to the builder

- Exact component names and file placement, following existing `src/app`, `src/components`, `src/lib`, and `supabase/migrations` conventions.
- Whether the site config refresh uses `router.refresh()` plus a provider effect or a small read endpoint; pick whichever keeps the existing provider as the single source of truth.
- Test file names and mock shapes, following current Vitest/React Testing Library patterns.
- Migration timestamp and SQL details, provided the invariants above hold.
