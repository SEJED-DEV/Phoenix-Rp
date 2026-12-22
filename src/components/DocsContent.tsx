"use client";

import { useState } from "react";
import { useSiteConfig } from "./SiteConfigProvider";
import type { SiteConfig } from "@/lib/site-config";

type DocMode = "user" | "dev";

const LAST_UPDATED = "2026-12-22";

export function DocsContent() {
  const [mode, setMode] = useState<DocMode>("user");
  const site = useSiteConfig();

  return (
    <div className="docs">
      <div className="docs-toolbar">
        <div className="docs-toggle" role="radiogroup" aria-label="Documentation type">
          <button
            type="button"
            role="radio"
            aria-checked={mode === "user"}
            className={`docs-toggle-btn${mode === "user" ? " is-active" : ""}`}
            onClick={() => setMode("user")}
          >
            User guide
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={mode === "dev"}
            className={`docs-toggle-btn${mode === "dev" ? " is-active" : ""}`}
            onClick={() => setMode("dev")}
          >
            Developer docs
          </button>
        </div>
        <p className="docs-updated">Last updated: {LAST_UPDATED}</p>
      </div>

      {mode === "user" ? <UserDocs site={site} /> : <DevDocs site={site} />}
    </div>
  );
}

function UserDocs({ site }: { site: SiteConfig }) {
  return (
    <div className="docs-body">
      <section className="docs-section">
        <p className="docs-section-kicker">Welcome</p>
        <h2 className="docs-heading">What is {site.siteName}?</h2>
        <p className="docs-text">
          {site.siteName} is a FiveM roleplay community built on passion,
          authenticity, and the spirit of Tunisia. It&apos;s a place where you
          can create a character, join a living city, and write your own story
          with other players.
        </p>
        <p className="docs-text">
          Whether you want to protect the city, save lives, build a business,
          or take risks in the underground — there&apos;s a place for you here.
        </p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Getting started</p>
        <h2 className="docs-heading">How to join</h2>
        <ol className="docs-list">
          <li className="docs-list-item">
            <strong>Join our Discord.</strong> This is where the community lives.
            Use the &ldquo;Join the Discord&rdquo; button on the home page or the Discord
            option in the Login menu.
          </li>
          <li className="docs-list-item">
            <strong>Read the rules and get ready.</strong> Take a moment to
            understand how the city works so everyone has a good experience.
          </li>
          <li className="docs-list-item">
            <strong>Connect to the server.</strong> Open FiveM and connect using{" "}
            <code className="docs-code">{site.connectCode}</code>.
          </li>
        </ol>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Choose your path</p>
        <h2 className="docs-heading">Life in the city</h2>
        <div className="docs-cards">
          {site.paths.map((path) => (
            <div className="docs-card" key={path.title}>
              <h3 className="docs-card-title">{path.title}</h3>
              <p className="docs-card-text">{path.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Website settings</p>
        <h2 className="docs-heading">Themes</h2>
        <p className="docs-text">
          You can change how the website looks using the theme switcher. On phones
          it lives inside the bottom-bar menu; on larger screens it stays in the
          top bar. There are four options:
        </p>
        <ul className="docs-list docs-list-bullets">
          <li className="docs-list-item">
            <strong>Phoenix</strong> — the default branded look (warm and dark).
          </li>
          <li className="docs-list-item">
            <strong>Light</strong> — a bright, clean look.
          </li>
          <li className="docs-list-item">
            <strong>Dark</strong> — a neutral dark look.
          </li>
          <li className="docs-list-item">
            <strong>System</strong> — follows your device&apos;s light/dark setting automatically.
          </li>
        </ul>
        <p className="docs-text">
          Your choice is saved in a small database record tied to a random browser
          ID, so it stays the same after cookies are cleared (as long as you use the
          same browser profile). We also save it in your browser for speed.
        </p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Website settings</p>
        <h2 className="docs-heading">Moving around the site</h2>
        <ul className="docs-list docs-list-bullets">
          <li className="docs-list-item">
            <strong>Floating menu bar.</strong> The bar at the top stays visible
            while you scroll (it floats over the page) and doesn&apos;t take extra layout space.
            On phones, navigation moves to a fixed bottom bar with a Discord login
            button and a menu.
          </li>
          <li className="docs-list-item">
            <strong>Login menu.</strong> On larger screens, the Login button opens a
            dropdown with Discord login and Join Discord items. On phones, the
            bottom bar has a direct Discord login button and the theme selector is
            inside the menu.
          </li>
          <li className="docs-list-item">
            <strong>Background video.</strong> The home page plays a short,
            silent city clip behind the title. If autoplay is blocked, it retries
            after your first interaction and a still image shows instead.
          </li>
          <li className="docs-list-item">
            <strong>Account &amp; notifications.</strong> After Discord sign-in, your profile photo opens a menu
            (Profile, Staff Panel for staff, Owner Settings for the owner, Logout). The bell shows notifications. Push notification settings live on{" "}
            <a className="docs-link" href="/profile">/profile</a>.
          </li>
          <li className="docs-list-item">
            <strong>Staff panel.</strong> Staff can open <a className="docs-link" href="/staff">/staff</a> to see Discord server stats and activity logs.
            Logs use friendly action labels and per-user chips; the active filters also control CSV/JSON exports. The owner-only gear opens settings for roles, permissions, Site Customise, and Discord connection status.
            In Site Customise, each section saves on its own; if a value is unsafe or empty, the page tells you what was changed and the site updates right away.
          </li>
          <li className="docs-list-item">
            <strong>Apply Center.</strong> Start at <a className="docs-link" href="/apply">/apply</a> and choose the
            Whitelist application (<a className="docs-link" href="/apply/whitelist">/apply/whitelist</a>). Sign in with
            Discord first; depending on staff configuration, an eligible Discord role may also be required. The Season III
            character application has 12 questions (English and Arabic) scored against a 100-point rubric. You may have
            only one pending application per form. Staff review decisions are final, and approval does not automatically
            assign a Discord role or send a DM/announcement.
          </li>
          <li className="docs-list-item">
            <strong>Page transitions.</strong> Moving between pages uses a subtle fade and blur so fixed navigation stays put.
            If your device requests reduced motion, the animations are turned off.
          </li>
          <li className="docs-list-item">
            <strong>Tour &amp; maintenance.</strong> The “Take the tour” section is a split-screen preview with Discord and connect buttons.
            If the owner turns maintenance on, visitors see a coming-back-soon screen with custom copy; the owner and settings managers can still browse.
          </li>
          <li className="docs-list-item">
            <strong>Changelog &amp; missing pages.</strong> See{" "}
            <a className="docs-link" href="/changelog">/changelog</a> for updates.
            If you open a bad link, a themed desert 404 page helps you get back home.
          </li>
          <li className="docs-list-item">
            <strong>Right-click menu.</strong> On a computer, right-click anywhere
            for the site&apos;s configured quick shortcuts. The owner can change these
            in Site Customise. Right-clicking inside a text field keeps the normal
            browser menu so copy and paste still work.
          </li>
          <li className="docs-list-item">
            <strong>Scrollbar.</strong> The scrollbar picks up the colors of your
            chosen theme.
          </li>
        </ul>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Staff updates</p>
        <h2 className="docs-heading">Application updates</h2>
        <p className="docs-text">Staff see a notice when the live application is behind GitHub main or when the production server checkout contains unpublished local changes. The owner can review incoming commit messages and changed files in the owner-only Application Update Center. Automatic updates are blocked while local modifications or local-only commits exist; those changes must be pushed on a feature branch and submitted as a pull request first. A clean update builds the production app and restarts the Phoenix systemd service. If the build or health check fails, the updater attempts to restore the previous commit and rebuild it. For help, contact the team through <a className="docs-link" href="https://discord.gg/pun3PXXDuE" target="_blank" rel="noopener noreferrer">Phoenix RP Discord</a>.</p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Need help?</p>
        <h2 className="docs-heading">Contact &amp; community</h2>
        <p className="docs-text">
          The fastest way to get help is to contact Sejed TRABELSSI:{" "}
          <a className="docs-link" href="https://sejed.dev" target="_blank" rel="noopener noreferrer">
            sejed.dev</a>
          .
        </p>
      </section>
    </div>
  );
}

function DevDocs({ site }: { site: SiteConfig }) {
  return (
    <div className="docs-body">
      <section className="docs-section">
        <p className="docs-section-kicker">Interface</p>
        <h2 className="docs-heading">Landing page components</h2>
        <ul className="docs-list docs-list-bullets">
          <li className="docs-list-item">
            <strong>Floating header:</strong> <code className="docs-code">SiteHeader</code> renders a fixed
            translucent pill (<code className="docs-code">.header-pill</code>) that stays on screen and takes no layout space.
            The header itself is <code className="docs-code">pointer-events: none</code> so the pill floats over content;
            section anchors and hero top padding clear it.
          </li>
          <li className="docs-list-item">
            <strong>Theme dropdown:</strong> <code className="docs-code">ThemeSwitcher</code> is a disclosure
            button plus a <code className="docs-code">role=&quot;radiogroup&quot;</code> popover of
            <code className="docs-code">role=&quot;radio&quot;</code> items. It closes on outside pointerdown and
            <code className="docs-code">Escape</code>, and reports state through
            <code className="docs-code">aria-expanded</code> / <code className="docs-code">aria-checked</code>.
          </li>
          <li className="docs-list-item">
            <strong>Hero video:</strong> <code className="docs-code">HeroVideo</code> plays
            <code className="docs-code">{site.heroVideoUrl}</code> muted and inline, fades in/out around the loop
            boundary, and falls back to <code className="docs-code">{site.heroPosterUrl}</code> plus the gradient.
          </li>
          <li className="docs-list-item">
            <strong>Dynamic site settings:</strong> <code className="docs-code">getSiteConfig()</code> reads the
            single <code className="docs-code">site_settings</code> row on the server and passes it through
            <code className="docs-code">SiteConfigProvider</code>. Site name, canonical URL, links, logo/favicon,
            hero media, server specs, shared UI labels, tour itinerary, taskbar links, quick-menu items, maintenance copy,
            and every landing-page heading/CTA/path/step are no longer hardcoded in components.
            <code className="docs-code">normalizeSiteCustomization()</code> validates configured destinations before render/persist.
            <code className="docs-code">{"{site}"}</code> and <code className="docs-code">{"{short}"}</code>{" "}
            placeholders keep the community name in sync.
          </li>
          <li className="docs-list-item">
            <strong>Login UI:</strong> Desktop uses a <code className="docs-code">Login</code> disclosure with
            Discord login and Join Discord items; mobile uses a fixed bottom bar
            (<code className="docs-code">MobileNav</code>) with a Discord login button and the theme switcher inside the menu.
          </li>
          <li className="docs-list-item">
            <strong>Context menu:</strong> <code className="docs-code">ContextMenu</code> is mounted in the root
            layout. It swaps the native right-click menu for a <code className="docs-code">role=&quot;menu&quot;</code>
            with arrow-key navigation, restores focus, closes on outside click/scroll/<code className="docs-code">Escape</code>,
            and only activates on <code className="docs-code">(pointer: fine)</code>. Inputs, textareas, selects,
            and <code className="docs-code">[data-native-menu]</code> keep the native menu.
          </li>
          <li className="docs-list-item">
            <strong>Tour layout:</strong> <code className="docs-code">src/app/page.tsx</code> renders a split-screen itinerary
            from <code className="docs-code">tour_items</code>, with the banner image, status chip, and connect code on the right.
            CTAs reuse <code className="docs-code">cta_discord_label</code> / <code className="docs-code">cta_connect_label</code>.
          </li>
          <li className="docs-list-item">
            <strong>Maintenance &amp; staff guard:</strong> <code className="docs-code">SiteChrome</code> uses
            <code className="docs-code">resolveMaintenanceEnabled()</code> / <code className="docs-code">canBypassMaintenance()</code>;
            <code className="docs-code">src/proxy.ts</code> returns a real <code className="docs-code">404</code> for unauthenticated
            staff pages. Owner-only settings APIs re-check session and permission server-side.
          </li>
          <li className="docs-list-item">
            <strong>Scroll reveals:</strong> <code className="docs-code">RevealObserver</code> adds
            <code className="docs-code">is-visible</code> via IntersectionObserver; the scrollbar is themed in
            <code className="docs-code">globals.css</code> (WebKit + Firefox). Reduced-motion users get static content.
          </li>
        </ul>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Overview</p>
        <h2 className="docs-heading">Project overview</h2>
        <p className="docs-text">
          This repository is the official web app for{" "}
          <strong>phoenixrp.online</strong> ({site.siteName}). It is a
          Next.js App Router application built with TypeScript and Supabase.
        </p>
        <ul className="docs-list docs-list-bullets">
          <li className="docs-list-item"><strong>Framework:</strong> Next.js 16 (App Router, <code className="docs-code">src/</code> directory, Turbopack)</li>
          <li className="docs-list-item"><strong>Language:</strong> TypeScript</li>
          <li className="docs-list-item"><strong>UI:</strong> React 19, CSS Modules + global theme tokens</li>
          <li className="docs-list-item"><strong>Backend/data:</strong> Supabase (<code className="docs-code">@supabase/supabase-js</code>, <code className="docs-code">@supabase/ssr</code>)</li>
          <li className="docs-list-item"><strong>Hosting target:</strong> phoenixrp.online</li>
        </ul>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Local setup</p>
        <h2 className="docs-heading">Run the project</h2>
        <pre className="docs-pre"><code>{`npm install
copy .env.example .env.local   # Windows
# then fill in Supabase values
npm run dev`}</code></pre>
        <p className="docs-text">
          The app runs at <code className="docs-code">http://localhost:3000</code>.
        </p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Environment</p>
        <h2 className="docs-heading">Environment variables</h2>
        <pre className="docs-pre"><code>{`NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
DISCORD_BOT_TOKEN=server-only-bot-token
DISCORD_GUILD_ID=server-only-guild-id
SITE_MAINTENANCE=1   # optional: 1 forces maintenance, 0 forces it off`}</code></pre>
        <p className="docs-text">
          These enable Supabase-backed theme persistence and public site settings.
          If they are missing or still placeholders, the site still runs with built-in
          fallback values and theme choice falls back to browser storage/cookies.
          Discord credentials are server-only: the UI receives connection status and role names,
          never token/guild values. Never commit real keys; use <code className="docs-code">.env.local</code>.
        </p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Database</p>
        <h2 className="docs-heading">Theme persistence (Supabase)</h2>
        <p className="docs-text">
          Theme choice is persisted in Supabase so it survives device resets and
          cookie clears. The source of truth is the <code className="docs-code">theme_preferences</code> table.
          Public site configuration lives in the single-row
          <code className="docs-code">site_settings</code> table and is read on the server for
          metadata, header/footer, hero media, specs, and all landing-page copy.
        </p>
        <p className="docs-text">Run <code className="docs-code">supabase/schema.sql</code> for a fresh project (or the migrations in <code className="docs-code">supabase/migrations/</code>) in the Supabase SQL editor. Existing projects also need the <code className="docs-code">service_role</code> grants migration before owner settings saves and audit writes can reach app tables:</p>
        <pre className="docs-pre"><code>{`create table public.theme_preferences (
  visitor_id text primary key,
  theme text not null check (theme in ('phoenix','light','dark','system')),
  updated_at timestamptz not null default now()
);`}</code></pre>
        <p className="docs-text">
          The site settings row also holds <code className="docs-code">site_url</code> (canonical URL and the base
          used to resolve relative favicon/logo paths), metadata fields, a <code className="docs-code">ui_labels</code>{" "}
          JSONB object for shared navigation/action labels, <code className="docs-code">paths</code> and{" "}
          <code className="docs-code">steps</code> and <code className="docs-code">tour_items</code> JSONB arrays of titles/descriptions,
          <code className="docs-code">nav_links</code> / <code className="docs-code">context_menu</code> JSONB arrays for the taskbar and quick menu,
          maintenance fields (<code className="docs-code">maintenance_enabled</code>, <code className="docs-code">maintenance_title</code>,{" "}
          <code className="docs-code">maintenance_message</code>, <code className="docs-code">maintenance_eta</code>), and optional
          bot fields (<code className="docs-code">bot_title</code>, <code className="docs-code">bot_description</code>,{" "}
          <code className="docs-code">bot_invite_url</code>) that render only when set. No bot details are
          hardcoded; the main public site does not publish them.
        </p>
        <p className="docs-text">
          Owner settings saves call <code className="docs-code">PATCH /api/staff/site-customization</code> with a
          <code className="docs-code">section</code> (<code className="docs-code">maintenance|nav|context|landing|tour</code>).
          The route reads the current row, normalizes only that section, updates only that section&apos;s columns, and returns
          <code className="docs-code">{"{ok,warnings,values}"}</code>. The UI shows warnings and refreshes the server-rendered site config.
          A DB trigger updates <code className="docs-code">site_settings.updated_at</code> on writes.
        </p>
        <p className="docs-text">
          Staff roles are stored in <code className="docs-code">staff_roles</code> with a persisted <code className="docs-code">sort_order</code>.
          The backfill migration seeds it from live Discord guild positions (descending), with Owner first and built-in Admin/User last.
          New/imported roles append after the current max. Owners reorder with <code className="docs-code">POST /api/staff/roles/reorder</code>
          (full <code className="docs-code">{"{ orderedIds: string[] }"}</code> permutation; rejects invalid, Owner-not-first, or admin-capability-breaking orders).
        </p>
        <p className="docs-text">
          Applications live in <code className="docs-code">application_forms</code> and{" "}
          <code className="docs-code">application_submissions</code> (service_role only, RLS enabled, no public policies).
          <code className="docs-code">application_forms.fields</code> is a JSONB array of{" "}
          <code className="docs-code">{`{ key, labelEn, labelAr, type, required, placeholderEn?, placeholderAr?, options?, points, rubricEn?, rubricAr? }`}</code>;
          the seeded <code className="docs-code">whitelist</code> form carries the exact 12 questions and 100-point rubric.
          <code className="docs-code">allowed_discord_role_ids</code> is optional: empty allows any logged-in Discord member,
          otherwise <code className="docs-code">fetchDiscordMemberRoleIds()</code> checks guild membership and fails closed.
          A partial unique index allows one <code className="docs-code">pending</code> submission per{" "}
          <code className="docs-code">(form_id, discord_id)</code>. Review scores are capped per field, decisions
          (<code className="docs-code">approved|denied</code>) are final, and approval sends no DMs/announcements and assigns
          no Discord roles automatically. Staff access requires <code className="docs-code">panel.access</code> plus{" "}
          <code className="docs-code">applications.manage</code> (Owner always has it; Whitelister and Head Whitelister
          receive it by name). Historical rows can be imported once via{" "}
          <code className="docs-code">scripts/import-whitelist-applications.py</code> (idempotent on form/discord/created_at).
        </p>
        <p className="docs-text">
          The app also stores a local <code className="docs-code">visitorId</code> (localStorage + cookie mirror) and sends it
          with theme API requests. The server resolves identity from cookie/header/query/body and
          upserts the preference. RLS policies in the schema allow anon read/write for this
          public preference; tighten to <code className="docs-code">auth.uid()</code> when auth is added.
        </p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">API</p>
        <h2 className="docs-heading">Theme API</h2>
        <div className="docs-api">
          <div className="docs-api-row">
            <span className="docs-method">GET</span>
            <code className="docs-code">/api/theme?visitorId=&lt;id&gt;</code>
          </div>
          <p className="docs-text">Returns the saved theme for the visitor. Falls back to cookie/default. Backfills DB when cookie exists but DB row is missing.</p>
          <div className="docs-api-row">
            <span className="docs-method docs-method-post">POST</span>
            <code className="docs-code">/api/theme</code>
          </div>
          <p className="docs-text">Body: <code className="docs-code">{`{ "theme": "phoenix|light|dark|system", "visitorId": "<id>" }`}</code>. Validates theme, upserts to Supabase, syncs cookie.</p>
        </div>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Frontend</p>
        <h2 className="docs-heading">Theme system</h2>
        <ul className="docs-list docs-list-bullets">
          <li className="docs-list-item"><strong>Tokens:</strong> CSS custom properties in <code className="docs-code">src/app/globals.css</code> under <code className="docs-code">:root[data-theme=&quot;...&quot;]</code>.</li>
          <li className="docs-list-item"><strong>Themes:</strong> <code className="docs-code">phoenix</code> (default), <code className="docs-code">light</code>, <code className="docs-code">dark</code>, <code className="docs-code">system</code> (follows <code className="docs-code">prefers-color-scheme</code>).</li>
          <li className="docs-list-item"><strong>Server:</strong> <code className="docs-code">layout.tsx</code> reads the theme cookie and sets <code className="docs-code">data-theme</code> on <code className="docs-code">&lt;html&gt;</code> for SSR.</li>
          <li className="docs-list-item"><strong>Client:</strong> <code className="docs-code">ThemeProvider</code> syncs with DB on mount, applies theme, listens for system changes, and uses a view-transition/crossfade when supported (with reduced-motion fallback).</li>
          <li className="docs-list-item"><strong>UI:</strong> <code className="docs-code">ThemeSwitcher</code> in the desktop header and mobile menu. Route changes use a light page-enter animation via <code className="docs-code">src/app/template.tsx</code>.</li>
          <li className="docs-list-item"><strong>Page swaps:</strong> <code className="docs-code">src/app/template.tsx</code> wraps the <code className="docs-code">.page-transition</code> fallback in React&apos;s <code className="docs-code">&lt;ViewTransition name=&quot;page-swap&quot;&gt;</code>. Opacity/filter-only <code className="docs-code">::view-transition-old(page-swap)</code> / <code className="docs-code">::view-transition-new(page-swap)</code> rules in <code className="docs-code">src/app/globals.css</code> keep fixed chrome anchored; a broad <code className="docs-code">prefers-reduced-motion: reduce</code> override disables <code className="docs-code">::view-transition-group(*)</code>, <code className="docs-code">::view-transition-image-pair(*)</code>, <code className="docs-code">::view-transition-old(*)</code>, and <code className="docs-code">::view-transition-new(*)</code> animations alongside the theme transition.</li>
        </ul>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Structure</p>
        <h2 className="docs-heading">Key files</h2>
        <pre className="docs-pre"><code>{`src/app/page.tsx                 # Landing page
src/app/layout.tsx               # Root layout + fonts + dynamic metadata
src/app/icon.tsx                 # Dynamic favicon from site settings
src/app/globals.css              # Theme tokens + base styles
src/app/api/theme/route.ts       # Theme GET/POST (Supabase persistence)
src/components/ThemeProvider.tsx   # Theme state + DB sync
src/components/ThemeSwitcher.tsx   # Theme dropdown (radiogroup popover)
src/components/SiteHeader.tsx      # Floating header / nav pill
src/components/MobileNav.tsx       # Fixed mobile bottom bar + menu
src/components/HeroVideo.tsx       # Hero loop + fade + poster fallback
src/components/ContextMenu.tsx     # Configurable right-click quick menu
src/components/SiteChrome.tsx      # Maintenance gate for public site
src/components/SiteCustomiseManager.tsx # Owner settings form
src/components/DiscordSettingsManager.tsx # Owner Discord status panel
src/components/RolesManager.tsx    # Owner role editor + Discord import + reorder
src/app/apply/page.tsx             # Public application hub (/apply)
src/app/apply/whitelist/page.tsx   # Whitelist form (/apply/whitelist)
src/app/staff/applications/page.tsx # Staff Application Center
src/lib/applications.ts            # Exact whitelist seed + validators
src/lib/applications-db.ts         # Supabase form/submission helpers
src/lib/applications-access.ts     # Discord login/role/pending eligibility
src/lib/discord-members.ts         # Guild member role lookup
scripts/import-whitelist-applications.py # One-time historical import
src/app/api/staff/roles/reorder/route.ts # Owner-only role reorder API
src/components/Reveal.tsx          # Scroll reveal observer
src/components/SiteFooter.tsx      # Footer
src/proxy.ts                      # Session refresh + staff 404 guard
src/lib/site.ts                  # Server-side site settings reader
src/lib/site-config.ts           # Site config types + fallback defaults
src/lib/site-customization.ts    # Safe nav/context/maintenance normalization
src/lib/site-maintenance.ts      # Maintenance env/DB resolution + bypass
src/lib/discord-roles.ts          # Server-only Discord status/role mapping
src/components/SiteConfigProvider.tsx # Client site config context
src/lib/theme.ts                 # Theme types/constants
src/lib/supabase/*               # Supabase client helpers
supabase/schema.sql              # DB schema (theme_preferences + site_settings)`}</code></pre>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Quality</p>
        <h2 className="docs-heading">Tests</h2>
        <p className="docs-text">
          Run <code className="docs-code">npm run test</code> (Vitest + Testing Library). Tests cover theme/env
          logic, session tokens, staff proxy, maintenance/customization helpers, Discord mapping, owner managers,
          and core landing-page rendering. Run <code className="docs-code">npm run lint</code> and{" "}
          <code className="docs-code">npx tsc --noEmit</code> before pushing.
        </p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Hosting</p>
        <h2 className="docs-heading">Production deployment (Linux VPS)</h2>
        <p className="docs-text">
          The reference server runs the app as a systemd service on <code className="docs-code">127.0.0.1:3010</code> and
          publishes it through a Cloudflare Tunnel. The existing site stack on port <code className="docs-code">3000</code> is left
          untouched; always pick a free port instead of stopping other services.
        </p>
        <pre className="docs-pre"><code>{`# one-command setup (installs Node if needed, builds, starts systemd unit)
APP_PORT=3010 bash scripts/setup-host.sh

# manual equivalent
cd /opt/phoenix-rp
npm install --legacy-peer-deps
npm run build
systemctl enable --now phoenix-rp.service

# health checks
curl -sI http://127.0.0.1:3010 | head -1
journalctl -u phoenix-rp.service -f`}</code></pre>
        <p className="docs-text">
          The service unit template lives in <code className="docs-code">scripts/phoenix-rp.service</code>. To route a hostname to the app,
          add an ingress rule pointing at <code className="docs-code">http://127.0.0.1:3010</code> and restart the tunnel
          (<code className="docs-code">cloudflared tunnel route dns &lt;tunnel&gt; &lt;host&gt;</code> then
          <code className="docs-code">pm2 restart tunnel</code> if the tunnel is PM2-managed). Keep a copy of the working config before editing.
        </p>
        <p className="docs-text">
          <code className="docs-code">next.config.ts</code> enables Cache Components, so pages that read cookies are marked
          <code className="docs-code">export const instant = false</code> to allow blocking prerender. The
          <code className="docs-code">src/proxy.ts</code> file (successor of <code className="docs-code">middleware.ts</code>) refreshes the Supabase session.
        </p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Deployment operations</p>
        <h2 className="docs-heading">Owner Application Update Center</h2>
        <p className="docs-text"><code className="docs-code">/staff/updates</code> is restricted to the locked owner and <code className="docs-code">updates.manage</code>. Its API fetches <code className="docs-code">origin/main</code> and compares the live checkout SHA, missing/ahead commits, working-tree changes, commit messages, and changed files. The update action rechecks authorization and cleanliness, then queues the fixed <code className="docs-code">scripts/update-production.sh</code> through a separate systemd transient unit. The script refuses non-main, dirty, or non-fast-forward checkouts; fast-forwards main, installs dependencies, builds, restarts <code className="docs-code">phoenix-rp.service</code>, and checks local HTTP health. A failed build/health check attempts to restore the prior commit. This is for the documented self-hosted Linux/systemd deployment, not serverless hosting.</p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Hosting / security</p>
        <h2 className="docs-heading">APISIX gateway (optional)</h2>
        <p className="docs-text">
          For production hosting, you can place APISIX in front of the app for WAF, rate limiting,
          IP rules, and JSON access logs. The quickstart runs via Docker (<code className="docs-code">run.api7.ai</code> script);
          point the upstream to the Next.js app (e.g. <code className="docs-code">127.0.0.1:3010</code>) and keep admin keys/ports locked down.
        </p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Contributing</p>
        <h2 className="docs-heading">For contributors</h2>
        <p className="docs-text">
          See <code className="docs-code">CONTRIBUTING.md</code> in the repository root for workflow, conventions,
          and the “keep docs/README/changelog updated” rule. Creator: <a className="docs-link" href="https://sejed.dev" target="_blank" rel="noopener noreferrer">sejed.dev</a>.
        </p>
      </section>
    </div>
  );
}


