import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of service for the Tunisian Phoenix RP website.",
};

const LAST_UPDATED = "2026-05-15";

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="doc-page">
        <div className="container doc-narrow">
          <div className="doc-hero">
            <p className="section-kicker">Legal</p>
            <h1 className="doc-title">Terms of Service</h1>
            <p className="doc-lead">
              The basic rules for using the Tunisian Phoenix RP website.
            </p>
            <p className="doc-meta">Last updated: {LAST_UPDATED}</p>
          </div>

          <div className="docs-body">
            <section className="docs-section">
              <h2 className="docs-heading">About this website</h2>
              <p className="docs-text">
                This website provides information about the Tunisian Phoenix RP
                FiveM roleplay community and links to our community spaces (such as
                Discord) and server connection.
              </p>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">Using the site</h2>
              <p className="docs-text">
                You may use this site for personal, lawful purposes. Please do not
                misuse it, attempt to disrupt it, or attempt to access systems or
                data you are not authorized to access.
              </p>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">Community &amp; server rules</h2>
              <p className="docs-text">
                Joining the Tunisian Phoenix RP community/server is subject to the
                community&apos;s rules and staff decisions. The Discord and in-game
                server may have their own rules that you must follow.
              </p>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">Third-party services</h2>
              <p className="docs-text">
                We link to third-party platforms (including Discord and FiveM/cfx.re).
                We are not responsible for those services or their content. Your use
                of them is governed by their own terms and policies.
              </p>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">Disclaimer</h2>
              <p className="docs-text">
                This site is provided &ldquo;as is&rdquo; for informational purposes. We
                try to keep information accurate and up to date, but we do not
                guarantee that everything will always be complete or error-free.
              </p>
              <p className="docs-text">
                Tunisian Phoenix RP is not affiliated with, endorsed by, or
                connected to Rockstar Games, Take-Two Interactive, or Cfx.re/FiveM.
              </p>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">Changes</h2>
              <p className="docs-text">
                We may update these terms as the project evolves. The &ldquo;Last
                updated&rdquo; date at the top of this page will reflect the latest
                version.
              </p>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">Contact</h2>
              <p className="docs-text">
                Questions about these terms? Reach us on Discord:{" "}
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
