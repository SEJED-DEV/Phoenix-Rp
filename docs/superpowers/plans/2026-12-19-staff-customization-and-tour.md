# Staff customization, maintenance, and tour redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish maintenance handling, owner Site Customise/Discord settings, DB-driven navigation/context menu, Discord role import, and the approved cinematic tour redesign, then verify and deploy only `phoenix-rp.service`.

**Architecture:** Server-only helpers validate `site_settings` and Discord API data; a Next 16 proxy returns real 404s for unauthenticated staff pages; owner-only route handlers mutate JSON settings; client managers edit those settings; the landing page renders DB-driven copy in a split-screen tour.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, CSS Modules, Vitest + Testing Library, Supabase self-hosted, jose session tokens.

**Spec:** `docs/superpowers/specs/2026-12-19-tour-redesign-design.md`

## Global Constraints

- Public site data comes from `site_settings`; only the legal footer structure is fixed.
- `/staff/*` and staff APIs return 404/401/403 for non-staff users.
- Locked owner Discord ID is `985444871722631199`.
- Never print or expose Discord bot token/guild values; only connection status in UI.
- Do not touch PM2 `site`, `bot`, or `tunnel`; deploy only `/opt/phoenix-rp` on port `3010` via `phoenix-rp.service`.
- Required checks: `npx tsc --noEmit`, `npx eslint --max-warnings=0`, `npm run test`, `npm run build`.
- Update README, CHANGELOG, CONTRIBUTING, in-site docs, privacy, and terms with each meaningful behavior change.

## Review Focus

- Maintenance bypass must require an authenticated owner/settings-manager — test in `site-maintenance.test.ts`.
- Configured nav/context hrefs must reject `javascript:` and protocol-relative URLs — test in `site-customization.test.ts`.
- Existing default roles Owner/Admin/User must always be visible when the DB returns rows, with a safe fallback when it does not — test in `roles-manager.test.tsx` and `staff/roles.test.ts`.
- Discord token/guild must never appear in rendered UI or API responses — test in `discord-settings-manager.test.tsx` and `api/discord-status.test.ts`.
- Reduced motion must keep the tour static — covered by existing reveal tests and CSS media query.

---

### Task 1: Maintenance gate and staff 404 proxy

**Files:**
- Modify: `src/lib/session-token.ts`, `src/lib/auth.ts`, `src/proxy.ts`
- Test: `src/lib/__tests__/site-maintenance.test.ts`, `src/components/__tests__/proxy.test.ts`

**Interfaces:**
- Produces: `resolveMaintenanceEnabled`, `canBypassMaintenance`, `verifySessionToken`, `proxy`.

- [x] **Step 1: Run the two failing tests and confirm root-cause failures**
- [x] **Step 2: Implement the minimal helpers and proxy guard so both pass**
- [x] **Step 3: Run `npx vitest run` on both files and confirm green**
- [x] **Step 4: Commit the task**

### Task 2: Site customization validation and owner API/UI

**Files:**
- Modify: `src/lib/site.ts`, `src/lib/site-config.ts`
- Create: `src/lib/site-customization.ts`, `src/components/SiteCustomiseManager.tsx`, `src/app/api/staff/site-customization/route.ts`
- Test: `src/lib/__tests__/site-customization.test.ts`, `src/components/__tests__/site-customise-manager.test.tsx`

**Interfaces:**
- Produces: `normalizeSiteCustomization(input, fallback)`, `PATCH /api/staff/site-customization`.

- [x] **Step 1: Watch the normalization/manager tests fail**
- [x] **Step 2: Implement normalization and the owner-only PATCH route**
- [x] **Step 3: Implement the owner Site Customise form**
- [x] **Step 4: Run task tests and confirm green**
- [x] **Step 5: Commit the task**

### Task 3: Discord settings status and role import

**Files:**
- Create: `src/lib/discord-roles.ts`, `src/components/DiscordSettingsManager.tsx`, `src/app/api/staff/discord-status/route.ts`, `src/app/api/staff/roles/import-discord/route.ts`
- Modify: `src/components/RolesManager.tsx`, `src/app/staff/settings/page.tsx`
- Test: `src/lib/__tests__/discord-roles.test.ts`, `src/components/__tests__/discord-settings-manager.test.tsx`, `src/components/__tests__/roles-manager.test.tsx`

**Interfaces:**
- Consumes: `mapDiscordRoles`, `fetchDiscordRoles`.
- Produces: `discordRoles` prop on `RolesManager`.

- [x] **Step 1: Watch Discord mapping/settings/role-import tests fail**
- [x] **Step 2: Implement server-only Discord status and role fetch/import**
- [x] **Step 3: Add “Bring Discord roles” UI to `RolesManager`**
- [x] **Step 4: Run task tests and confirm green**
- [x] **Step 5: Commit the task**

### Task 4: DB-driven header and context menu

**Files:**
- Modify: `src/components/SiteHeader.tsx`, `src/components/MobileNav.tsx`, `src/components/ContextMenu.tsx`, `src/app/globals.css`
- Test: `src/components/__tests__/site-header.test.tsx`, `src/components/__tests__/context-menu.test.tsx`

**Interfaces:**
- Consumes: `site.navLinks`, `site.contextMenuItems`.

- [x] **Step 1: Watch header/context-menu tests fail**
- [x] **Step 2: Render configured nav links and context actions**
- [x] **Step 3: Run task tests and confirm green**
- [x] **Step 4: Commit the task**

### Task 5: Cinematic tour redesign

**Files:**
- Modify: `src/app/page.tsx`, `src/app/page.module.css`
- Test: `src/components/__tests__/home.test.tsx`

**Interfaces:**
- Consumes: `site.tourItems`, `site.bannerUrl`, `site.discordUrl`, `site.connectUrl`, `site.connectCode`.

- [x] **Step 1: Watch the tour CTA test fail**
- [x] **Step 2: Build the split-screen markup and CSS**
- [x] **Step 3: Run task tests and confirm green**
- [x] **Step 4: Commit the task**

### Task 6: Schema, docs, verification, and deploy

**Files:**
- Modify: `supabase/migrations/20261219000000_site_customization_and_maintenance.sql`, `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `src/app/docs/page.tsx`, `src/components/DocsContent.tsx`, `src/app/privacy/page.tsx`, `src/app/terms/page.tsx`
- Create: no new files

- [x] **Step 1: Apply migration to local Supabase on the server**
- [x] **Step 2: Update README/CHANGELOG/CONTRIBUTING/in-site docs/privacy/terms**
- [x] **Step 3: Run all required checks**
- [ ] **Step 4: Push `main` and deploy only `phoenix-rp.service`**
- [ ] **Step 5: Smoke-test `/`, `/staff`, `/staff/logs`, `/staff/settings`, `/api/staff/roles`, `/api/staff/logs`**
