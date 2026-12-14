import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy policy for the Tunisian Phoenix RP website.",
};

const LAST_UPDATED = "2026-05-15";

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="doc-page">
        <div className="container doc-narrow">
          <div className="doc-hero">
            <p className="section-kicker">Legal</p>
            <h1 className="doc-title">Privacy Policy</h1>
            <p className="doc-lead">
              How the Tunisian Phoenix RP website handles your information.
            </p>
            <p className="doc-meta">Last updated: {LAST_UPDATED}</p>
          </div>

          <div className="docs-body">
            <section className="docs-section">
              <h2 className="docs-heading">Summary</h2>
              <p className="docs-text">
                We keep this simple. This website does not require an account and
                does not collect personal information like your name, email, or
                payment details. We only store a small preference (your theme
                choice) so the site looks the way you picked.
              </p>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">What we store</h2>
              <ul className="docs-list docs-list-bullets">
                <li className="docs-list-item">
                  <strong>Theme preference:</strong> one of <code className="docs-code">phoenix</code>,{" "}
                  <code className="docs-code">light</code>, <code className="docs-code">dark</code>, or{" "}
                  <code className="docs-code">system</code>.
                </li>
                <li className="docs-list-item">
                  <strong>A random visitor ID:</strong> a randomly generated
                  identifier (not your name, not your IP) used to keep your theme
                  preference. It is saved in your browser (local storage/cookie)
                  and in our database so your choice persists across devices and
                  browser resets when the same browser profile is used.
                </li>
              </ul>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">Where it is stored</h2>
              <p className="docs-text">
                Theme preferences are stored in a Supabase database managed for
                this project. A copy is also kept in your browser (local storage
                and a cookie) to make the site load with your chosen theme.
              </p>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">Cookies &amp; local storage</h2>
              <p className="docs-text">
                We use a cookie/local-storage value for your theme and visitor ID.
                These are functional (they make the site remember your choice), not
                advertising trackers.
              </p>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">Third-party services</h2>
              <p className="docs-text">
                This site links to third-party services we do not control, such as
                Discord and FiveM (cfx.re). When you click those links, their own
                policies apply.
              </p>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">Your choices</h2>
              <p className="docs-text">
                You can clear your browser&apos;s cookies/local storage at any time to
                remove the local copy of your preference. Because the preference is
                also stored by a random visitor ID, clearing browser data may cause a
                new ID to be created on your next visit.
              </p>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">Contact</h2>
              <p className="docs-text">
                For privacy questions, reach us through our Discord:{" "}
                <a className="docs-link" href="https://discord.gg/XWTehUwsNb" target="_blank" rel="noopener noreferrer">
                  discord.gg/XWTehUwsNb
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
