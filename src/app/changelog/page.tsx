import type { Metadata } from "next";
import { getSiteConfig } from "@/lib/site";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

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
      <SiteHeader />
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
            {getEntries(site.siteName).map((entry) => (
              <section className="docs-section" key={entry.version}>
                <p className="docs-section-kicker">{entry.date}</p>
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
              </section>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
