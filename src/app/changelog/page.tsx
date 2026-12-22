import type { Metadata } from "next";
import { getSiteConfig } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteConfig();
  return {
    title: "Changelog",
    description: `What changed in the ${site.siteName} website, in plain language.`,
  };
}

type Entry = {
  version: string;
  date: string;
  note: string;
  sections: { title: string; items: string[] }[];
};

function getEntries(siteName: string): Entry[] {
  return [
  {
    version: "Owner Errors & Incident Center",
    date: "2026-12-22",
    note: "Automatic application diagnostics and a full-permission incident investigation workspace.",
    sections: [
      {
        title: "Added",
        items: [
          "Automatic capture of uncaught browser errors, unhandled promise rejections, root rendering failures, and same-origin API responses with HTTP 500 or higher.",
          "Persistent Supabase incident records with severity, source, route, occurrence counts, and available signed-in actor context.",
          "A full-permission-only Errors Center with incident cards, technical details, and a copy action that includes the 60 seconds of recorded activity before the latest occurrence.",
          "Credential redaction and a best-effort diagnostics intake so reporting failures do not interrupt the original page.",
          "Migration 20261222000800_error_incident_logger.sql and dedicated monitoring documentation.",
          "Server-side Discord member scan diagnostics with sanitized exception details, safe operation labels, and correlation IDs.",
          "Automatic recovery of server-recorded sync incidents only after the matching scan operation succeeds.",
        ]
      },
      {
        title: "Security",
        items: [
          "Both the Errors page and its staff APIs require every permission in the current permission registry, enforced server-side.",
          "The incident report includes only activity already recorded in audit logs; it does not claim to reconstruct unlogged actions."
        ]
      },
      {
        title: "Deployment note",
        items: [
          "This update is committed to GitHub main. Production remains unchanged until explicit owner approval in the Staff Update Center."
        ]
      }
    ]
  },
  {
    version: "Discord Role Sync & Staff Directory Update",
    date: "2026-12-22",
    note: "A major staff administration update for importing Discord roles, synchronizing the member directory, and preserving role history.",
    sections: [
      {
        title: "Added",
        items: [
          "Owner-only Manage Site Roles controls for importing supported Discord roles and starting a full member directory scan.",
          "Login-time synchronization that maps imported Discord roles to Phoenix site roles while preserving manual assignments.",
          "A daily directory scan, manual owner-triggered scans, one global scan lock, and Discord rate-limit-aware pagination.",
          "Member role snapshots and append-only role history, including departure cleanup and controlled restoration.",
          "A documented production machine profile and hosting compatibility guidance for VPS, Railway, Render, Fly.io, Vercel, and static hosts.",
        ],
      },
      {
        title: "Improved",
        items: [
          "The public user guide and developer documentation now explain role import, member synchronization, scan locking, history, and hosting requirements.",
          "The internal Discord sync route no longer exports the route configuration that conflicts with Next.js Cache Components.",
        ],
      },
      {
        title: "Deployment note",
        items: [
          "The first production build attempt for this release failed and the updater restored the previous application revision. The scheduler database migration completed successfully and remains applied; this release is not considered deployed until a later owner-approved deployment succeeds.",
        ],
      },
    ],
  },
  {
    version: "Phoenix RP — Public Navigation & Operations Patch",
    date: "2026-12-22",
    note: "A broad quality-of-life release focused on consistent navigation, staff operations, applications, documentation, and safer production updates.",
    sections: [
      {
        title: "Added",
        items: [
          "Shared desktop navigation, mobile bottom bar, account dropdown, and footer across every public page, including applications, profile, documentation, changelog, and legal pages.",
          "Database-driven application form routes so every active form published in the Apply Center opens its own page.",
          "A first-party Phoenix RP 404 page with the configured community logo and clear routes back to the homepage and help guide.",
          "A redesigned Staff Operations overview with live Discord metrics, permission-aware quick actions, recently active members, and an account access summary.",
          "A detailed user manual inside /docs and a standalone docs/USER_GUIDE.md for players, applicants, and staff.",
          "A complete independent HOSTING.md guide for deploying a separate copy with your own Supabase project, Discord OAuth application, Linux server, and hostname.",
          "Server-enforced application approval rules: at least 70/100 points, no self-review, and full-permission administrators required to approve staff applicants.",
          "Automatic staff workspace refresh every 20 seconds while visible and when returning to the tab, without a full browser reload.",
        ],
      },
      {
        title: "Fixed",
        items: [
          "The missing mobile account dropdown on application pages by rendering the shared SiteHeader and MobileNav consistently across public routes.",
          "Relative uploaded logo and favicon resolution so the dynamic /icon route uses the deployed app host, matching the navbar instead of a different canonical host.",
          "The owner Update Center's same-origin validation behind Cloudflare/reverse proxies, which could reject valid deployment requests with HTTP 403.",
          "The post-confirmation deployment redirect so accepted updates open the live /deployment-status/ progress page.",
          "Unknown application slugs now use the custom 404 experience instead of an empty application state.",
        ],
      },
      {
        title: "Improved",
        items: [
          "Removed the recent Audit event feed from the Staff overview; the dedicated Activity Logs module remains available.",
          "Refined the documentation layout with a clearer hierarchy, responsive guide switcher, readable content panels, and mobile spacing.",
          "Documented and enforced the repository's main-only workflow: direct commits to main, no branches or pull requests unless the owner explicitly requests them, and detailed release-note-style commit descriptions.",
        ],
      },
    ],
  },
  {
    version: "Website update",
    date: "2026-12-18",
    note: "Latest website improvements.",
    sections: [
      {
        title: "Added",
        items: [
          "Discord login for the preview site, with your Discord avatar and name shown after signing in.",
          "Profile page with account details, role tags, and device notification settings.",
          "Staff Control Center (staff-only) with roles, members, and activity logs.",
          "Notification bell with an empty-state view when there are no notifications.",
          "PWA install support and push notification support (when configured on the server).",
        ],
      },
      {
        title: "Improved",
        items: [
          "Profile and staff pages redesigned to match the Phoenix site theme.",
          "Mobile bottom bar now shows the notification bell and account menu.",
          "Push notification setup now shows clearer error messages.",
        ],
      },
    ],
  },
  {
    version: "Website update",
    date: "2026-12-15",
    note: "Earlier website improvements.",
    sections: [
      {
        title: "Added",
        items: [
          "A dedicated changelog page so updates are easy to find on the site.",
          "A custom 404 page with an interactive desert scene that follows your selected theme.",
          "A floating pill navbar that stays visible while you scroll and no longer takes layout space.",
          "A theme dropdown (Phoenix, Light, Dark, System) with keyboard support and saved preference. On phones it lives inside the bottom-bar menu.",
          "A desktop Login dropdown with Discord login and Join Discord options, plus a fixed mobile bottom bar with a direct Discord login button. The login URL is configurable (defaults to the main site's Discord bot login endpoint).",
          "DB-backed site settings for the site name, canonical URL, links, logo/favicon, hero media, spec values, metadata, shared UI labels and all landing-page copy - changing them in Supabase updates the site and shared menus.",
          "Optional, DB-driven bot details that appear only when configured. No bot values are hardcoded because the main site does not publish them.",
          "A DB-driven about backdrop and favicon, so changing the banner, logo or canonical URL updates the visuals without a rebuild.",
          "A custom desktop right-click menu with quick actions (Discord, copy connect code, back to top).",
          "A themed custom scrollbar that matches the active look.",
          "Smooth theme-change and page-enter animations (with reduced-motion support).",
        ],
      },
      {
        title: "Improved",
        items: [
          "The hero background video starts more reliably and retries playback when the browser blocks autoplay.",
          "Docs, Privacy, and Terms pages now share the same visual style as the main site.",
          "The hero and about section visuals were rebalanced for clearer, more readable presentation.",
        ],
      },
    ],
  },
  {
    version: "Initial release",
    date: "2026-05-15",
    note: `The first public version of the ${siteName} website.`,
    sections: [
      {
        title: "Highlights",
        items: [
          "Branded landing page with hero video, city paths, and a clear join flow.",
          "Four-theme system (Phoenix, Light, Dark, System) with saved preference.",
          "In-site Docs with User and Developer guides, plus Privacy and Terms pages.",
          "Supabase-backed theme preference storage with a safe browser fallback.",
        ],
      },
    ],
  },
  ];
}

export default async function ChangelogPage() {
  const site = await getSiteConfig();
  return (
    <>
      <main className="doc-page">
        <div className="container doc-narrow">
          <div className="doc-hero">
            <p className="section-kicker">Updates</p>
            <h1 className="doc-title">Changelog</h1>
            <p className="doc-lead">
              A clear record of what changed on the {site.siteName} website.
            </p>
          </div>

          <div className="docs-body">
            {Object.entries(
              getEntries(site.siteName).reduce<Record<string, Entry[]>>((groups, entry) => {
                (groups[entry.date] ??= []).push(entry);
                return groups;
              }, {})
            ).map(([date, entries]) => (
              <section className="docs-section" key={date}>
                <p className="docs-section-kicker">{date}</p>
                {entries.map((entry) => (
                  <div className="changelog-day-entry" key={entry.version}>
                    <h2 className="docs-heading">{entry.version}</h2>
                    <p className="docs-text">{entry.note}</p>
                    {entry.sections.map((section) => (
                      <div key={section.title} className="changelog-group">
                        <h3 className="changelog-group-title">{section.title}</h3>
                        <ul className="docs-list docs-list-bullets">
                          {section.items.map((item) => (
                            <li className="docs-list-item" key={item}>
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ))}
              </section>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
