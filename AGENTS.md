<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project rules (Phoenix RP)

- Keep `README.md` always updated with a clear general overview of the project (what it is, stack, setup, structure, key features).
- Keep `CONTRIBUTING.md` and `CHANGELOG.md` updated with every meaningful change.
- Keep in-site docs updated with every behavior/setup/data change:
  - `/docs` (`src/app/docs/page.tsx`, `src/components/DocsContent.tsx`) must always include both **User guide** (simple, non-technical) and **Developer docs** (technical/code-level) views.
  - `/privacy` and `/terms` must reflect actual data handling and current terms.
- When adding/changing features, routes, env vars, schema, or integrations, update README + CHANGELOG + in-site docs/privacy/terms in the same change.


## Owner-directed Git workflow

- Work directly on the existing `main` branch for this repository. Do not create temporary, feature, design, or experiment branches, and do not open pull requests unless the repository owner explicitly asks for them.
- Commit approved changes directly to `main` and push to `origin main`.
- Every commit must have a descriptive subject and a meaningful multi-line body. The body should read like a release note: summarize the purpose, then list the important fixes, features, behavior changes, and affected areas. Never use placeholder messages such as `update`, `fix`, or `changes` by themselves.
- Do not delete or rewrite `main`. Branch cleanup is performed only when the owner explicitly requests it.
