# Contributing to Tunisian Phoenix RP Website

Thanks for helping improve the Phoenix RP website.

## Ground rules

- **Keep docs in sync.** Any change to features, behavior, setup, routes, env vars, or data/storage must be reflected in the same change:
  - `README.md` (general project overview)
  - `CHANGELOG.md` (what changed)
  - the in-site docs at `/docs` (`src/components/DocsContent.tsx` and/or `src/app/docs/page.tsx`)
  - `src/app/privacy/page.tsx` and `src/app/terms/page.tsx` when data handling or terms change
- **Keep site content in Supabase.** Public site data (name, canonical URL, metadata, links, media, specs, shared UI labels, headings, CTAs, paths/steps/tour JSONB, nav links, quick-menu items, maintenance copy, and optional bot info) belongs in `site_settings`; don't hardcode it in components. Use `{site}`/`{short}` placeholders for the community name. Update schema/migrations and docs when fields change.
- **Keep owner settings owner-only.** New staff settings routes must verify the locked owner session plus the required permission, return `404` for other users, and never echo Discord bot credentials or guild IDs.
- **Validate configured links.** Nav/context-menu hrefs must pass the shared safe-href normalization before being rendered or persisted.
- **Ship migrations with schema changes.** Mirror incremental SQL in `supabase/migrations/` and `supabase/schema.sql`; apply migrations in order (including `application_forms`/`application_submissions` and `applications.manage`) before relying on new data. Application field/answer/score changes need validation tests in `src/lib/__tests__/applications*.test.ts` and route/component tests for save/review flows.
- **Keep the site content accurate.** The landing page reflects the real community (links, names, copy). Don't invent features or links.
- **Prefer small, focused commits.** Each commit should cover a coherent change and include a descriptive subject plus a detailed release-note-style body.

## Local setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create env file:
   ```bash
   copy .env.example .env.local
   ```
   Fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Set up the database by running `supabase/schema.sql` in the Supabase SQL editor.
4. Start dev server:
   ```bash
   npm run dev
   ```

## Project conventions

- **Stack:** Next.js (App Router) + TypeScript + Supabase.
- **Source lives in `src/`.** Pages in `src/app/`, shared UI in `src/components/`, helpers in `src/lib/`.
- **Styling:** global theme tokens in `src/app/globals.css`; page/component styles in CSS Modules (e.g. `page.module.css`). Use existing CSS variables (`--bg`, `--ink`, `--accent`, etc.) so all 4 themes keep working.
- **Themes:** `phoenix` (default), `light`, `dark`, `system`. Any new UI must look correct in all four.
- **Keep it accessible:** semantic HTML, visible focus, labels, keyboard-friendly controls, respect `prefers-reduced-motion`.
- **No secrets in code.** Use env vars; never commit `.env.local`.

## Making changes

1. Update the existing `main` branch (`git switch main && git pull --ff-only origin main`). Do not create a new branch or pull request unless the repository owner explicitly requests it.
2. Make the change directly on `main`.
3. Run checks:
   ```bash
   npm run lint
   npx tsc --noEmit
   npm run build
   ```
4. Update `README.md`, `CHANGELOG.md`, and `/docs`/privacy/terms as needed.
5. Commit with a detailed subject and body, then push directly with `git push origin main`. Include screenshots or a clear visual summary when changing the interface.

## Docs structure (in-site)

- `/docs` — documentation page with a toggle:
  - **User guide:** simple, non-technical.
  - **Developer docs:** technical details, setup, API, schema, file map.
- `/privacy` — privacy policy (must match actual data handling).
- `/terms` — terms of service.

When you change how data is stored or what is collected, update `/privacy` in the same change. When you change product behavior/setup, update `/docs` and `README.md`.

