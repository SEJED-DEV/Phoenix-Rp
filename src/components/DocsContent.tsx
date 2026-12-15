"use client";

import { useState } from "react";

type DocMode = "user" | "dev";

const LAST_UPDATED = "2026-05-15";

export function DocsContent() {
  const [mode, setMode] = useState<DocMode>("user");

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

      {mode === "user" ? <UserDocs /> : <DevDocs />}
    </div>
  );
}

function UserDocs() {
  return (
    <div className="docs-body">
      <section className="docs-section">
        <p className="docs-section-kicker">Welcome</p>
        <h2 className="docs-heading">What is Tunisian Phoenix RP?</h2>
        <p className="docs-text">
          Tunisian Phoenix RP is a FiveM roleplay community built on passion,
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
            Use the &ldquo;Join the Discord&rdquo; button on the home page.
          </li>
          <li className="docs-list-item">
            <strong>Read the rules and get ready.</strong> Take a moment to
            understand how the city works so everyone has a good experience.
          </li>
          <li className="docs-list-item">
            <strong>Connect to the server.</strong> Open FiveM and connect using{" "}
            <code className="docs-code">cfx.re/join/bddk9b4</code>.
          </li>
        </ol>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Choose your path</p>
        <h2 className="docs-heading">Life in the city</h2>
        <div className="docs-cards">
          <div className="docs-card">
            <h3 className="docs-card-title">Law enforcement</h3>
            <p className="docs-card-text">
              Protect the city and uphold the law. Bring order to the streets
              with discipline and purpose.
            </p>
          </div>
          <div className="docs-card">
            <h3 className="docs-card-title">Emergency services</h3>
            <p className="docs-card-text">
              Answer the call when it matters most. Save lives and keep the
              city standing.
            </p>
          </div>
          <div className="docs-card">
            <h3 className="docs-card-title">Civilian life</h3>
            <p className="docs-card-text">
              Build a name, a business, and a story of your own. The city is
              what you make of it.
            </p>
          </div>
          <div className="docs-card">
            <h3 className="docs-card-title">The underground</h3>
            <p className="docs-card-text">
              Take risks, build an empire, and carve out your place in the
              shadows.
            </p>
          </div>
        </div>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Website settings</p>
        <h2 className="docs-heading">Themes</h2>
        <p className="docs-text">
          You can change how the website looks using the theme switcher at the
          top of the page. There are four options:
        </p>
        <ul className="docs-list docs-list-bullets">
          <li className="docs-list-item">
            <strong>Phoenix</strong> — the default Phoenix RP look (warm and dark).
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
          Your choice is saved to your account on our site so it stays the same
          even if you clear cookies or use a different device later (as long as
          you use the same browser profile). We also save it in your browser for
          speed.
        </p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Website settings</p>
        <h2 className="docs-heading">Moving around the site</h2>
        <ul className="docs-list docs-list-bullets">
          <li className="docs-list-item">
            <strong>Floating menu bar.</strong> The bar at the top stays visible
            while you scroll (it floats over the page) and doesn&apos;t take extra layout space.
            On phones it collapses into a menu button.
          </li>
          <li className="docs-list-item">
            <strong>Theme dropdown.</strong> Tap the theme button, then pick
            Phoenix, Light, Dark, or System. The menu closes after you choose.
          </li>
          <li className="docs-list-item">
            <strong>Background video.</strong> The home page plays a short,
            silent city clip behind the title. If autoplay is blocked, it retries
            after your first interaction and a still image shows instead.
          </li>
          <li className="docs-list-item">
            <strong>Changelog &amp; missing pages.</strong> See{" "}
            <a className="docs-link" href="/changelog">/changelog</a> for updates.
            If you open a bad link, a themed desert 404 page helps you get back home.
          </li>
          <li className="docs-list-item">
            <strong>Right-click menu.</strong> On a computer, right-click anywhere
            for shortcuts: Home, The city, Docs, Discord, copy the connect code, or
            jump back to the top. Right-clicking inside a text field keeps the
            normal browser menu so copy and paste still work.
          </li>
          <li className="docs-list-item">
            <strong>Scrollbar.</strong> The scrollbar picks up the colors of your
            chosen theme.
          </li>
        </ul>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Need help?</p>
        <h2 className="docs-heading">Contact &amp; community</h2>
        <p className="docs-text">
          The fastest way to get help is through our Discord community:{" "}
          <a className="docs-link" href="https://discord.gg/XWTehUwsNb" target="_blank" rel="noopener noreferrer">
            discord.gg/XWTehUwsNb
          </a>
          .
        </p>
      </section>
    </div>
  );
}

function DevDocs() {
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
            <code className="docs-code">/videos/hero-loop.mp4</code> muted and inline, fades in/out around the loop
            boundary, and falls back to <code className="docs-code">/images/hero-poster.jpg</code> plus the gradient.
          </li>
          <li className="docs-list-item">
            <strong>Context menu:</strong> <code className="docs-code">ContextMenu</code> is mounted in the root
            layout. It swaps the native right-click menu for a <code className="docs-code">role=&quot;menu&quot;</code>
            with arrow-key navigation, restores focus, closes on outside click/scroll/<code className="docs-code">Escape</code>,
            and only activates on <code className="docs-code">(pointer: fine)</code>. Inputs, textareas, selects,
            and <code className="docs-code">[data-native-menu]</code> keep the native menu.
          </li>
          <li className="docs-list-item">
            <strong>Scroll reveals:</strong> <code className="docs-code">RevealObserver</code> adds
            <code className="docs-code">is-visible</code> via IntersectionObserver; the scrollbar is themed in
            <code className="docs-code">globals.css</code> (WebKit + Firefox).
          </li>
        </ul>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Overview</p>
        <h2 className="docs-heading">Project overview</h2>
        <p className="docs-text">
          This repository is the official web app for{" "}
          <strong>phoenixrp.online</strong> (Tunisian Phoenix RP). It is a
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
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key`}</code></pre>
        <p className="docs-text">
          These enable Supabase-backed theme persistence. If they are missing or
          still placeholders, the site still runs and theme choice falls back to
          browser storage/cookies until Supabase is configured.
          Never commit real keys; use <code className="docs-code">.env.local</code>.
        </p>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Database</p>
        <h2 className="docs-heading">Theme persistence (Supabase)</h2>
        <p className="docs-text">
          Theme choice is persisted in Supabase so it survives device resets and
          cookie clears. The source of truth is the <code className="docs-code">theme_preferences</code> table.
        </p>
        <p className="docs-text">Run <code className="docs-code">supabase/schema.sql</code> in the Supabase SQL editor:</p>
        <pre className="docs-pre"><code>{`create table public.theme_preferences (
  visitor_id text primary key,
  theme text not null check (theme in ('phoenix','light','dark','system')),
  updated_at timestamptz not null default now()
);`}</code></pre>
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
          <li className="docs-list-item"><strong>Client:</strong> <code className="docs-code">ThemeProvider</code> syncs with DB on mount, applies theme, listens for system changes.</li>
          <li className="docs-list-item"><strong>UI:</strong> <code className="docs-code">ThemeSwitcher</code> in the header.</li>
        </ul>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Structure</p>
        <h2 className="docs-heading">Key files</h2>
        <pre className="docs-pre"><code>{`src/app/page.tsx                 # Landing page
src/app/layout.tsx               # Root layout + fonts + metadata
src/app/globals.css              # Theme tokens + base styles
src/app/api/theme/route.ts       # Theme GET/POST (Supabase persistence)
src/components/ThemeProvider.tsx   # Theme state + DB sync
src/components/ThemeSwitcher.tsx   # Theme dropdown (radiogroup popover)
src/components/SiteHeader.tsx      # Floating header / nav pill
src/components/MobileNav.tsx       # Mobile disclosure menu
src/components/HeroVideo.tsx       # Hero loop + fade + poster fallback
src/components/ContextMenu.tsx     # Custom right-click menu
src/components/Reveal.tsx          # Scroll reveal observer
src/components/SiteFooter.tsx      # Footer
src/lib/theme.ts                 # Theme types/constants
src/lib/supabase/*               # Supabase client helpers
supabase/schema.sql              # DB schema (theme_preferences)`}</code></pre>
      </section>

      <section className="docs-section">
        <p className="docs-section-kicker">Quality</p>
        <h2 className="docs-heading">Tests</h2>
        <p className="docs-text">
          Run <code className="docs-code">npm run test</code> (Vitest + Testing Library). Tests cover theme/env
          logic and core landing-page rendering. Run <code className="docs-code">npm run lint</code> and{" "}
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


