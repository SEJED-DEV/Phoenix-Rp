import type { Metadata } from "next";
import { getSiteConfig } from "@/lib/site";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteConfig();
  return {
    title: "Privacy Policy",
    description: `Privacy policy for the ${site.siteName} website.`,
  };
}

const LAST_UPDATED = "2026-12-21";

export default async function PrivacyPage() {
  const site = await getSiteConfig();
  return (
    <>
      <SiteHeader />
      <main className="doc-page">
        <div className="container doc-narrow">
          <div className="doc-hero">
            <p className="section-kicker">Legal</p>
            <h1 className="doc-title">Privacy Policy</h1>
            <p className="doc-lead">
              How the {site.siteName} website handles your information.
            </p>
            <p className="doc-meta">Last updated: {LAST_UPDATED}</p>
          </div>

          <div className="docs-body">
            <section className="docs-section">
              <h2 className="docs-heading">Summary</h2>
              <p className="docs-text">
                We keep this simple. This website does not require an account and
                does not collect personal information like your name, email, or
                payment details. We store a small preference (your theme choice)
                and read public site settings so the site looks the way you picked
                and shows the community&apos;s current details.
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
                <li className="docs-list-item">
                  <strong>Discord account (when you log in):</strong> Discord ID,
                  username, and avatar returned by Discord OAuth so we can show your
                  account, manage staff access, and send notifications.
                </li>
                <li className="docs-list-item">
                  <strong>Notifications and push subscription data:</strong> notification
                  records and (if you enable push) your browser push endpoint/keys.
                  Push subscription keys are stored encrypted.
                </li>
                <li className="docs-list-item">
                  <strong>Applications:</strong> when you submit a character application, we store your Discord ID,
                  username, your answers, reviewer name/ID and review note, per-question scores, total score, status,
                  and creation/review timestamps so staff can review your submission. Applications are not announced and
                  we do not send you DMs about them; approval does not automatically assign Discord roles.
                </li>
                <li className="docs-list-item">
                  <strong>Audit logs:</strong> action logs (for example login, role
                  changes, site-customization saves, Discord role imports, and UI
                  actions) for security and staff operations.
                </li>
                <li className="docs-list-item">
                  <strong>Owner settings &amp; Discord status:</strong> when the owner
                  opens the settings panel, the server checks Discord bot credentials
                  to report connection status and guild/role names. Bot tokens and guild
                  IDs are never returned to the browser or written to the audit log.
                </li>
              </ul>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">Where it is stored</h2>
              <p className="docs-text">
                Application forms and submissions are also stored in Supabase and are readable/writable only by the
                server using service-role credentials; staff with the <code className="docs-code">applications.manage</code>
                permission can view and review them. Theme preferences are stored in a Supabase database managed for
                this project. A copy is also kept in your browser (local storage
                and a cookie) to make the site load with your chosen theme. Public
                site settings (name, links, logo, media, and copy) are also read
                from Supabase so operators can change them without editing code.
              </p>
            </section>

            <section className="docs-section">
              <h2 className="docs-heading">Cookies &amp; local storage</h2>
              <p className="docs-text">
                We use a cookie/local-storage value for your theme and visitor ID.
                These are functional (they make the site remember your choice), not
                advertising trackers. If you use Discord login on next.phoenixrp.online,
                we store a secure session cookie and keep Discord account/profile data
                needed for staff access and notifications.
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
                <a className="docs-link" href={site.discordUrl} target="_blank" rel="noopener noreferrer">
                  {site.discordUrl.replace(/^https?:\/\//, "")}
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
