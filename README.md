<div align="center">

# Tunisian Phoenix RP

### The official website for a community-built FiveM roleplay experience.

[![Website](https://img.shields.io/badge/Website-phoenixrp.online-e34b42?style=for-the-badge)](https://phoenixrp.online)
[![Next.js](https://img.shields.io/badge/Next.js-16-111111?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Database-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

**Born from fire, built by the community.**

[Visit the website](https://phoenixrp.online) · [Read the user guide](./docs/USER_GUIDE.md) · [Self-hosting guide](./HOSTING.md) · [Report an issue](https://github.com/SEJED-DEV/Phoenix-Rp/issues)

</div>

---

## About

Tunisian Phoenix RP is a community website built for a FiveM roleplay server. It brings the public community experience, applications, account features, and staff operations together in one responsive web application.

The project is built with Next.js, React, TypeScript, and Supabase. Its site content and visual identity can be managed through the owner settings interface, while production releases remain under explicit owner approval.

## Features

### Public website
- Cinematic landing page with configurable hero media, community information, server details, and calls to action.
- Responsive navigation for desktop and mobile.
- Configurable site name, logo, favicon, metadata, page copy, navigation links, and community destinations.
- Theme preferences with Phoenix, light, dark, and system modes.
- Branded documentation, changelog, privacy, terms, and not-found pages.

### Accounts and applications
- Discord OAuth sign-in and profile page.
- Public application hub with configurable application forms and eligibility rules.
- Whitelist application flow with staff review.
- Application status and review tools for authorised staff, with a 70/100 approval threshold, self-review prevention, and elevated approval requirements for staff applicants.

### Staff workspace
- Permission-based staff control center with automatic background refresh of server-rendered staff data.
- Role and permission management.
- Application review and moderation tools.
- Audit/activity logs.
- Full-permission-only Errors & Incidents Center with automatic browser/API error capture and copyable one-minute activity reports.
- Site customisation and owner settings.
- Owner-only production Update Center with commit review and explicit approval before deployment.

### Notifications and installability
- In-app notifications for supported account activity and release announcements.
- Optional browser push notifications when Web Push credentials are configured and the visitor has granted permission.
- Web app manifest and service worker for supported installable-browser experiences.

## Technology

| Area | Technology |
|---|---|
| Framework | Next.js App Router |
| UI | React |
| Language | TypeScript |
| Database and server-side data | Supabase |
| Authentication | Discord OAuth |
| Browser push | Web Push / VAPID |
| Testing | Vitest and Testing Library |
| Runtime | Node.js |

## Getting started

### Requirements

- Node.js compatible with the version used by the project.
- npm.
- A Supabase project for database-backed features.
- A Discord application for Discord sign-in.

### 1. Clone the repository

```bash
git clone https://github.com/SEJED-DEV/Phoenix-Rp.git
cd Phoenix-Rp
npm install
```

### 2. Configure environment variables

Create a local environment file:

```bash
cp .env.example .env.local
```

Then configure the values required for the features you intend to use. Never commit `.env.local`, OAuth secrets, service-role keys, encryption keys, or VAPID private keys.

Common configuration groups include:

- **Supabase:** project URL, public/anonymous key, and server-side service-role key.
- **Discord OAuth:** client ID, client secret, and callback URL.
- **Session security:** a strong session secret and encryption key.
- **Browser push (optional):** VAPID public key, private key, and subject.
- **Discord server integration (optional):** bot token and guild ID.

Use [`.env.example`](./.env.example) as the authoritative list of supported variable names and [`HOSTING.md`](./HOSTING.md) for deployment configuration. Keep all private values server-side.

### 3. Set up the database

1. Create a Supabase project.
2. Apply the SQL schema and migrations in `supabase/` to that project.
3. Configure the matching Supabase environment variables.
4. Keep the service-role key private; it must never be exposed to browser code.

The repository contains database schema and migration definitions only. It does not include a copy of the production database, production credentials, or a hosted Supabase instance.

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Useful commands

```bash
npm run dev       # Start the local development server
npm run build     # Create a production build
npm run start     # Start the production server
npm run test      # Run the test suite
npm run lint      # Run lint checks
```

## Project layout

```text
src/
  app/             Next.js routes, pages, and API handlers
  components/      Shared interface and feature components
  lib/             Authentication, permissions, data access, and utilities
supabase/
  migrations/      Incremental database migrations
  schema.sql       Consolidated database schema
public/
  deployment-status/  Static deployment-status page
  sw.js               Service worker
docs/
  USER_GUIDE.md       Guide for website users
  DEVELOPER_GUIDE.md  Technical project documentation
scripts/           Development, database, and hosting scripts
```

## Hosting

Phoenix RP requires a Node.js server or compatible container; it cannot run as a static-only website. The recommended production machine is **2 vCPU, 4 GB RAM, and 40 GB SSD** with Ubuntu/Debian. Use **4 vCPU, 8–16 GB RAM, and 80 GB SSD** if the same VPS also hosts Supabase/PostgreSQL.

Supported deployment choices include a Linux VPS (recommended), Railway, Render, and Fly.io with scheduler/updater adjustments. Vercel is possible after moving the long-running Discord scan into a background worker and replacing VPS-specific systemd automation. Static-only hosts such as GitHub Pages are not compatible with the full application. See [HOSTING.md](./HOSTING.md) for exact requirements and platform notes.

## Documentation

- **[User Guide](./docs/USER_GUIDE.md)** — using the website, accounts, applications, notifications, and staff features.
- **[Developer Guide](./docs/DEVELOPER_GUIDE.md)** — application structure, implementation details, and development workflow.
- **[Error Monitoring](./docs/ERROR_MONITORING.md)** — incident capture, access controls, privacy safeguards, and report contents.
- **[Self-Hosting Guide](./HOSTING.md)** — deployment requirements and instructions for running an independent installation.
- **[Changelog](./CHANGELOG.md)** — notable project changes.

## Security and responsible configuration

- Do not commit secrets, database exports, user data, private keys, or production environment files.
- Use a separate Supabase project and Discord application for development or self-hosted deployments.
- Configure OAuth callback URLs and allowed origins for your own domain.
- Use HTTPS in production.
- Restrict server-side credentials to trusted server code.
- Review database migrations before applying them to an existing database.
- Report security vulnerabilities privately to the project maintainer rather than publishing exploit details in an issue.

## Production releases

Pushing code to GitHub does **not** automatically deploy this application. The production Update Center presents incoming changes for review, and the authorised owner must explicitly approve the exact release before deployment begins.

This approval requirement is intentional: a GitHub push alone must never cause an unexpected production restart or downtime.

## Community

- **Website:** [phoenixrp.online](https://phoenixrp.online)
- **Support:** [Sejed.dev Support](https://sejed.dev)

## Credits and license

Created and maintained by **[Sejed TRABELSSI](https://sejed.dev)**.

See [LICENSE](./LICENSE) for the terms governing use, modification, and distribution. Third-party packages and assets remain subject to their respective licenses.
