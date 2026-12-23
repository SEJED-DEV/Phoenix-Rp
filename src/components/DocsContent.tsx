"use client";

import { useState } from "react";
import { useSiteConfig } from "./SiteConfigProvider";
import type { SiteConfig } from "@/lib/site-config";

type DocMode = "user" | "dev";

const LAST_UPDATED = "2026-12-23";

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

      <section className="docs-section">
        <p className="docs-section-kicker">Staff operations</p>
        <h2 className="docs-heading">Discord and FiveM log sources</h2>
        <p className="docs-text">The desktop-only <code className="docs-code">/staff/logs</code> page requires staff panel access and asks staff to choose a source each time; the choice is not persisted. Discord Logs and FiveM Logs read message history from the allow-listed channels in Phoenix RP's Discord server <code className="docs-code">1537457377689866431</code>. The server API uses the server-only <code className="docs-code">DISCORD_BOT_TOKEN</code> and a fixed allow-list of channel IDs supplied for that guild; a separate <code className="docs-code">DISCORD_GUILD_ID</code> setting is not required for log retrieval. The bot needs View Channel and Read Message History in every configured log channel. The viewer renders Discord Components V2 containers, sections, text displays, thumbnails, media galleries, separators, files, and link buttons alongside traditional embeds. Nested layout nodes are rendered separately from leaf media and link nodes, keeping the component union type-safe. Discord and FiveM views share client-side advanced filters for keyword/message ID, author, date range, bot-only, rich messages, and attachments; filters apply to messages loaded into the current view. Each Discord and FiveM channel has its own clearly separated channel card and dedicated message view; selecting a channel loads only that channel's history while retaining the shared filters. Website Logs remains the separate audit-log explorer.</p>
      </section>
    </div>
  );
}

function UserDocs({ site }: { site: SiteConfig }) {
  return (
    <div className="docs-body">
      <section className="docs-section">
        <p className="docs-section-kicker">01 / Start here</p>
        <h2 className="docs-heading">Welcome to {site.siteName}</h2>
        <p className="docs-text">
          This guide explains how to use the Phoenix RP website, sign in, manage your account,
          submit applications, and access staff tools when they are assigned to you. You do not
          need technical knowledge to use the website.
        </p>
        <p className="docs-text">
          The website is the community hub. Discord is used for announcements and communication,
          while FiveM is where you join the roleplay server. Keep your Discord account secure and
          use the same account whenever you sign in to the website.
        </p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">02 / Your account</p>
        <h2 className="docs-heading">Sign in with Discord</h2>
        <ol className="docs-list">
          <li className="docs-list-item"><strong>Open the account control.</strong> On desktop, use the Login button in the floating header. On a phone, use the Login with Discord control in the bottom bar.</li>
          <li className="docs-list-item"><strong>Authorize Phoenix RP.</strong> Discord displays the identity information requested by the website. Review the prompt and approve it to continue.</li>
          <li className="docs-list-item"><strong>Return to the website.</strong> Your Discord name and avatar appear in the account control when sign-in succeeds.</li>
          <li className="docs-list-item"><strong>Use the account menu.</strong> Select your avatar/name to open the menu. It contains Profile and Logout; Staff Panel appears for staff members, and Owner Settings appears for the owner.</li>
        </ol>
        <p className="docs-text">
          Signing in does not automatically make an account staff or grant extra permissions.
          Staff access is assigned by the community owner through the staff role system.
        </p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">03 / Navigation</p>
        <h2 className="docs-heading">Find your way around</h2>
        <ul className="docs-list docs-list-bullets">
          <li className="docs-list-item"><strong>Desktop header.</strong> The floating navigation stays available while you browse. Configured links show the active section, and the account control opens a custom dropdown with the actions allowed for your account.</li>
          <li className="docs-list-item"><strong>Mobile bottom bar.</strong> On phones, the navigation is moved to a fixed bar at the bottom of the screen. It includes your account control (or Discord login), notifications when signed in, and the menu button.</li>
          <li className="docs-list-item"><strong>Mobile account menu.</strong> Tap your avatar/name to open the same account actions available on desktop: Profile, Staff Panel when authorized, Owner Settings for the owner, and Logout. Tap outside or press Escape to close it.</li>
          <li className="docs-list-item"><strong>Menu links.</strong> The custom navigation panel opens the site's configured links and theme selector. It highlights the current page, closes after navigation, and supports Escape and outside-click dismissal. Some links may open Discord or another external service in a new tab.</li>
          <li className="docs-list-item"><strong>Footer.</strong> The footer contains community links, documentation, changelog, privacy information, and terms.</li>
        </ul>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">04 / Personal settings</p>
        <h2 className="docs-heading">Profile, themes, and notifications</h2>
        <h3 className="docs-card-title">Your profile</h3>
        <p className="docs-text">
          Open the account menu and choose <strong>Profile</strong> to review your signed-in account
          and notification preferences. Your displayed name and avatar come from Discord.
        </p>
        <h3 className="docs-card-title">Choose a theme</h3>
        <ul className="docs-list docs-list-bullets">
          <li className="docs-list-item"><strong>Phoenix:</strong> the default branded appearance.</li>
          <li className="docs-list-item"><strong>Light:</strong> a brighter interface.</li>
          <li className="docs-list-item"><strong>Dark:</strong> a neutral dark interface.</li>
          <li className="docs-list-item"><strong>System:</strong> follows your device's appearance preference.</li>
        </ul>
        <p className="docs-text">On desktop, open the theme control in the header. On mobile, open the bottom-bar menu and use the Theme selector. Your preference is saved for the browser and, when the database is available, synchronized with your website preference.</p>
        <h3 className="docs-card-title">Notifications</h3>
        <p className="docs-text">The notification bell opens your website notifications. Open Profile to manage push notifications for the current device. Your browser may ask permission before it can display notifications; choose Allow only if you want them. If you previously blocked permission, change it in your browser's site settings.</p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">05 / Applications</p>
        <h2 className="docs-heading">How to submit an application</h2>
        <ol className="docs-list">
          <li className="docs-list-item"><strong>Open the Apply Center.</strong> Choose Apply from the website navigation or visit <a className="docs-link" href="/apply">/apply</a>.</li>
          <li className="docs-list-item"><strong>Choose an available form.</strong> Each card explains what the application is for. Forms that are closed or unavailable cannot be submitted.</li>
          <li className="docs-list-item"><strong>Sign in with Discord.</strong> Applications are linked to your Discord account so staff can identify the submission.</li>
          <li className="docs-list-item"><strong>Check eligibility.</strong> Some forms require specific Discord roles. Depending on the rules configured for that form, you may need at least one allowed role, every required role, and must not have any excluded role. If you are not eligible, the form explains that it cannot be submitted.</li>
          <li className="docs-list-item"><strong>Answer every question carefully.</strong> Read the wording and any instructions before submitting. Do not submit jokes, copied answers, or information that is not yours.</li>
          <li className="docs-list-item"><strong>Submit once and wait.</strong> The system prevents more than one active submission per form. An application that is pending or on hold remains active; wait for staff to complete the review instead of submitting another.</li>
        </ol>
        <h3 className="docs-card-title">What happens after submission?</h3>
        <p className="docs-text">Your application is stored for the staff team to review. Staff may score answers, place the application on hold, approve, or deny the submission. Approval requires at least 70/100. Applicants cannot review their own submissions, including staff members. Approval of an application submitted by a staff member is restricted to the locked Owner or a reviewer with an Admin role and every staff permission. Applicants receive website notifications for submission and status changes; staff may optionally send a separate Discord direct message. Approval does not automatically assign a Discord role or guarantee an in-game position.</p>
        <p className="docs-text">If the form says you are ineligible, check that you are signed in to the correct Discord account and that you have the required server roles. If you believe the role information is incorrect, contact staff through the official Discord server.</p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">06 / Staff workspace</p>
        <h2 className="docs-heading">Using the Staff Panel</h2>
        <p className="docs-text">The Staff Panel is only visible to accounts that have been granted staff access. Open your account menu and select Staff Panel, or visit <a className="docs-link" href="/staff">/staff</a> after signing in. The panel has its own navigation and does not use the public site's desktop header or mobile bottom bar.</p>
        <div className="docs-cards">
          <div className="docs-card"><h3 className="docs-card-title">Overview</h3><p className="docs-card-text">Shows the current Discord community snapshot, your assigned roles, recently active members, pending application activity, and shortcuts to the tools your permissions allow you to use. Staff pages refresh their server-rendered data automatically about every 20 seconds while visible and when you return to the tab.</p></div>
          <div className="docs-card"><h3 className="docs-card-title">Logs</h3><p className="docs-card-text">Every visit starts with a required source choice: Discord Logs, FiveM Logs, or Website Logs. The choice is not saved. Discord and FiveM messages are read from their dedicated server channels; Website Logs contains Phoenix website audit events. Application-related website entries link directly to the individual submitted application. The log workspace is desktop and laptop only. Member profiles show the three latest role-history actions; use Check more to open Logs, then choose Website Logs to view that member’s records.</p></div>
          <div className="docs-card"><h3 className="docs-card-title">Errors &amp; incidents</h3><p className="docs-card-text">A full-permission-only diagnostic center that automatically records supported browser errors, failed application API responses, and fatal rendering errors. Discord role failures are also recorded server-side with the Discord HTTP status, API error code/message, operation, target identifiers, and safe network exception details where available. Browser reports capture the structured API error and incident ID without collecting request reasons, cookies, tokens, or full request bodies. Each incident has a copy action that includes the recorded activity from the 60 seconds immediately before its latest occurrence. Secret-like values are redacted from reports.</p></div>
          <div className="docs-card"><h3 className="docs-card-title">Application Center</h3><p className="docs-card-text">Authorized reviewers can open submissions, read answers, apply review scores, and record a decision. Approval requires 70/100 or higher; self-review is blocked, and staff applicants can only be approved by the locked Owner or an Admin with every staff permission. Reviewers can place applications on hold while arranging a conversation. Applicants receive in-site status notifications, and reviewers can optionally send a Discord DM. Form managers can edit questions and eligibility rules when those permissions are assigned.</p></div>
          <div className="docs-card"><h3 className="docs-card-title">Roles &amp; access</h3><p className="docs-card-text">Authorized managers can assign website permissions to staff roles, choose from an expanded icon library, and enable, disable, or delete eligible roles. Disabled roles remain assigned for record keeping but no longer grant permissions. Protected Owner/User roles and the last active admin-capable role cannot be disabled. Application permissions remain separate capabilities.</p></div>
          <div className="docs-card"><h3 className="docs-card-title">Site configuration</h3><p className="docs-card-text">The owner and authorized settings managers can update supported public-site content and navigation. Each settings section has its own save action; check the confirmation message after saving.</p></div>
          <div className="docs-card"><h3 className="docs-card-title">Manage Site Roles &amp; Discord sync</h3><p className="docs-card-text">The owner can import supported Discord roles from Staff → Settings → Manage Site Roles, configure their Phoenix permissions, and start a full member directory scan. The system also performs a scheduled scan about every 24 hours. Scans share one global lock and respect Discord rate limits. When a member leaves Discord, automatically imported Phoenix roles are removed while manually assigned site roles remain. Role changes are kept in history, and restoration is an explicit action.</p></div>
          <div className="docs-card"><h3 className="docs-card-title">Deployment Center</h3><p className="docs-card-text">Owner-only tool for reviewing the latest GitHub release and deploying it to the production server. A deployment may briefly interrupt the website. Follow the live deployment status page after confirming an update.</p></div>
        </div>
        <p className="docs-text">You may not see every section listed above. Navigation items and API actions are restricted by your assigned permissions. If a tool is missing, ask the owner to review your role rather than attempting to access another staff member's account.</p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">07 / Updates and community</p>
        <h2 className="docs-heading">Changelog, maintenance, and the 404 page</h2>
        <ul className="docs-list docs-list-bullets">
          <li className="docs-list-item"><strong>Changelog:</strong> visit <a className="docs-link" href="/changelog">/changelog</a> to read about site and application changes.</li>
          <li className="docs-list-item"><strong>Maintenance:</strong> during planned maintenance, the public site may show a notice explaining that it is temporarily unavailable. Check the official Discord for updates.</li>
          <li className="docs-list-item"><strong>Page not found:</strong> if a link is outdated or typed incorrectly, the custom 404 page offers links back to the homepage and help documentation.</li>
          <li className="docs-list-item"><strong>Join the city:</strong> use the community's Discord and FiveM connect links shown on the homepage. Your server connect address is <code className="docs-code">{site.connectCode}</code>.</li>
        </ul>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">08 / Troubleshooting</p>
        <h2 className="docs-heading">Common questions</h2>
        <h3 className="docs-card-title">Discord login did not return to the site</h3>
        <p className="docs-text">Make sure pop-ups and redirects are not blocked, complete the Discord authorization, and return to the same browser where you started. If the issue repeats, sign out of Discord in that browser and try again. Never share your Discord password or authorization code with staff.</p>
        <h3 className="docs-card-title">My account menu or navigation is missing</h3>
        <p className="docs-text">Refresh the page once and check that the page has finished loading. On mobile, the account menu opens by tapping your avatar/name in the bottom bar; the three-line menu button is a separate navigation menu.</p>
        <h3 className="docs-card-title">I cannot submit an application</h3>
        <p className="docs-text">Confirm that the form is open, that you are signed in with the correct Discord account, and that you meet the displayed role requirements. If you already have a pending submission, wait for staff to finish reviewing it.</p>
        <h3 className="docs-card-title">Notifications are not appearing</h3>
        <p className="docs-text">Check browser notification permission, device focus/do-not-disturb settings, and the push notification settings on your Profile page. Some browsers do not support every push feature.</p>
        <h3 className="docs-card-title">A staff tool says access is unavailable</h3>
        <p className="docs-text">Staff tools are permission-controlled. Contact the owner if you believe you should have access. Do not repeatedly retry an action that your account is not authorized to perform.</p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">09 / Help</p>
        <h2 className="docs-heading">Contact the community</h2>
        <p className="docs-text">For application questions, eligibility issues, account access, or general community support, contact the team through the official <a className="docs-link" href={site.discordUrl} target="_blank" rel="noopener noreferrer">Phoenix RP Discord server</a>. For website and technical support, visit <a className="docs-link" href="https://sejed.dev" target="_blank" rel="noopener noreferrer">sejed.dev</a>.</p>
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
          The site settings row also holds <code className="docs-code">site_url</code> (canonical URL); relative uploaded logo and favicon assets
          resolve against <code className="docs-code">NEXT_PUBLIC_SITE_URL</code> first, metadata fields, a <code className="docs-code">ui_labels</code>{" "}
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
          New/imported roles append after the current max. Roles also carry an <code className="docs-code">is_active</code> state; inactive roles remain assigned but contribute no effective permissions. The Owner and User roles are protected, and at least one active admin-capable role is required. Owners reorder with <code className="docs-code">POST /api/staff/roles/reorder</code>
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
          A partial unique index allows one active <code className="docs-code">pending</code> submission per{" "}
          <code className="docs-code">(form_id, discord_id)</code>; an <code className="docs-code">on_hold</code> submission also blocks a duplicate application. Review scores are capped per field, decisions
          (<code className="docs-code">approved|denied|on_hold</code>) are recorded, approval requires at least 70/100, self-review is forbidden, and staff applicants require a full-permission reviewer. Applicants receive status notifications, and a reviewer can optionally send a Discord DM. Approval does not automatically assign Discord roles. Staff access requires <code className="docs-code">panel.access</code> plus{" "}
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
        <p className="docs-section-kicker">Staff operations</p>
        <h2 className="docs-heading">Live staff workspace and review authorization</h2>
        <p className="docs-text">The shared <code className="docs-code">StaffWorkspace</code> calls <code className="docs-code">router.refresh()</code> every 20 seconds while visible and when the browser tab regains focus. This updates the current server-rendered staff route without a full page reload. Sidebar application counts poll every 30 seconds; the notification bell maintains its own unread-notification polling.</p>
        <p className="docs-text">Application approval is enforced by <code className="docs-code">PATCH /api/staff/applications/submissions/[id]</code>: the server recalculates the rubric score, rejects approvals below 70/100, blocks an applicant from reviewing their own submission, and checks the applicant&apos;s active staff roles. A staff applicant can only be approved by the locked Owner or an Admin holding every permission in <code className="docs-code">ALL_PERMISSIONS</code>. If the staff-role lookup fails, approval fails closed with HTTP 503. Client-side disabled buttons are only a usability layer; the API is authoritative.</p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Staff operations</p>
        <h2 className="docs-heading">Discord role and member directory sync</h2>
        <p className="docs-text">The owner-only <code className="docs-code">Staff → Settings → Manage Site Roles</code> page imports supported Discord roles and maps them to Phoenix site roles. Login-time synchronization assigns matching imported roles while preserving manual assignments. Managed/integration roles and <code className="docs-code">@everyone</code> are not imported as ordinary assignable site roles.</p>
        <p className="docs-text">A full scan is available on demand and runs automatically about every 24 hours. All full scans share a database-backed global lease, including scans started from the member directory, so only one scan runs at a time. Discord pagination is sequential and rate-limit retries are respected. Each fetched page is now persisted through the service-role-only PostgreSQL function `apply_discord_member_page`: member snapshots, detected role-history events, and Discord-sourced Phoenix role assignments commit in one transaction or roll back together. Replaying a page is safe, and manual role assignments are preserved. The directory records every guild member, but automatic Discord role synchronization creates Phoenix role assignments only for members with an existing Phoenix profile (the assignment table enforces this relationship). Staff can manually assign a Phoenix role to a directory member who has never logged in: the role API provisions a minimal profiles row from the saved Discord record, with last_login_at left null until OAuth login. This does not create a session or send a welcome notification. Manual role changes are applied to the mapped Discord role and the Phoenix database together; a role without an explicit Discord mapping is rejected rather than silently creating website-only access. The bot needs Manage Roles, and its highest role must be above the role being managed. If the database write fails after Discord accepts the change, the API attempts to compensate by reverting the Discord change. When a member leaves the guild, automatic Discord-derived Phoenix roles are removed, but manual assignments remain. Restoring a Discord role creates a new history event and remains subject to the bot's permissions and role hierarchy. Apply migrations `20261222000900` through `20261222001100` before deploying the rebuilt sync code.</p>
        <p className="docs-text">The internal <code className="docs-code">PUT /api/internal/discord-role-sync</code> endpoint requires the server-only <code className="docs-code">PHOENIX_DISCORD_SYNC_SECRET</code>. The systemd timer installed by <code className="docs-code">scripts/install-discord-role-sync-timer.sh</code> triggers data synchronization only; it does not deploy application releases. Database migrations <code className="docs-code">20261222000600</code> and <code className="docs-code">20261222000700</code> create the member history, scheduler lock, and deliberate-import exclusions.</p>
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
        <h2 className="docs-heading">Production deployment and machine requirements</h2>
        <p className="docs-text">Recommended production machine: <strong>2 vCPU, 4 GB RAM, and 40 GB SSD</strong> on Ubuntu 22.04/24.04 or Debian 12/13. The minimum evaluation size is 1 vCPU, 2 GB RAM, and 20 GB SSD, but production builds may need more memory. If the same VPS also hosts Supabase/PostgreSQL, use at least 4 vCPU, 8–16 GB RAM, and 80 GB SSD with off-machine backups.</p>
        <p className="docs-text">The full application needs a Node.js server or container. A Linux VPS is the best fit for the included systemd updater and daily role-sync timer. Railway, Render, and Fly.io can run the app with changes to scheduling and deployment automation. Vercel is possible only after moving long-running Discord scans to a background worker and replacing VPS-specific systemd tasks. Static-only hosting (for example GitHub Pages) cannot run the server APIs, OAuth callback, staff tools, or scheduled synchronization. See <code className="docs-code">HOSTING.md</code> for the detailed compatibility table and current provider references.</p>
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
        <p className="docs-section-kicker">Diagnostics / security</p>
        <h2 className="docs-heading">Error monitoring and incident reports</h2>
        <p className="docs-text">The browser monitor captures uncaught runtime errors, unhandled promise rejections, and same-origin API responses with HTTP 500 or higher. The Next.js route and root error boundaries report rendering failures, while the Next.js instrumentation hook captures unhandled server request errors centrally. The Errors Center formats incident timestamps in UTC to keep server and browser initial text identical; avoid environment-dependent `toLocaleString()` calls during initial rendering because they can trigger React hydration error #418. Client incidents also include a limited browser snapshot (locale/time zone, viewport, screen size, pixel ratio, online/visibility state, service-worker control state, and navigation type), displayed with the user-agent and sanitized metadata. Full URLs, query strings, cookies, storage, request bodies, and page content are excluded. Discord member-sync network failures retain safe nested cause fields (such as system error code and syscall) after bounded retries, helping distinguish DNS, connection, and timeout issues without exposing credentials or response payloads. Use **Copy all incidents** to export the complete incident history in paginated JSON (up to 20,000 records); the action requires the same full Errors Center permissions. Incidents are stored in the Supabase <code className="docs-code">error_incidents</code> table. The Errors Center and its APIs require every permission in <code className="docs-code">ALL_PERMISSIONS</code>, checked server-side.</p>
        <p className="docs-text">Copying an incident includes recorded audit events from the 60 seconds before its latest occurrence. It cannot reconstruct actions that were never logged. Sensitive values must not be included in diagnostic metadata. Apply migration <code className="docs-code">20261222000800_error_incident_logger.sql</code> before using persistent incident storage. See <code className="docs-code">docs/ERROR_MONITORING.md</code> for the operational details.</p>
        <p className="docs-text">Discord member-directory scan failures are captured server-side with a sanitized exception, stack when available, a correlation ID, and an explicit operation stage such as Discord fetch, directory read/upsert, role-event insert, or role-assignment read/delete/upsert. This distinguishes Discord API failures from Supabase connectivity or query failures. Sanitized nested network causes are included in server logs and incident metadata. The browser receives a generic error rather than raw database or Discord exception text. A server-recorded incident is automatically resolved only when the same scan and same operation later succeeds; another scan or unrelated successful request cannot resolve it. Scan IDs, cursors, request bodies, and credentials are excluded from diagnostic metadata. Other incidents are automatically marked resolved after 48 hours with no new occurrence, measured from `last_seen_at`. The incident card displays a resolution note explaining that this is an inactivity-based closure, not proof that the underlying issue was fixed. If the error happens again, it is recorded as a new incident.</p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Security</p>
        <h2 className="docs-heading">Installation identity and security controls</h2>
        <p className="docs-text">The installation owner is configured with the server-only <code className="docs-code">PHOENIX_OWNER_DISCORD_ID</code> environment variable. It is never compiled into client code or seeded into the database from the repository. The configured Discord account receives the locked Owner role on successful login. If the variable is missing, owner-only access is not granted. Discord and FiveM log channel IDs are supplied through server-only `DISCORD_LOG_CHANNELS_JSON`, which is shared by the channel navigation and API allow-list. Apply migration <code className="docs-code">20261223000100_configurable_owner.sql</code> when upgrading an existing installation, then restart the app after setting the environment variable.</p>
        <p className="docs-text">Push subscriptions accept only HTTPS endpoints on supported browser push providers, validate public-key material, and cannot be reassigned from another account. Push test messages have bounded content and same-site relative navigation. Public error intake has bounded payloads and stricter rate limiting. Deployment approval requests require an Origin header matching a trusted application host.</p>
        <p className="docs-text">GitHub Actions validates lint, TypeScript, tests, production build, and high-severity dependency advisories. These checks do not replace server hardening: the current self-hosted updater still requires privileged system operations, so do not change the application service account independently until the updater has been moved behind a narrowly scoped privileged helper.</p>
        <p className="docs-text">See <code className="docs-code">HOSTING.md</code> for required environment configuration and operational security guidance.</p>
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


