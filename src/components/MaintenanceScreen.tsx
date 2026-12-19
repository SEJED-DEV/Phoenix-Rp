import Link from "next/link";
import type { SiteConfig } from "@/lib/site-config";

export function MaintenanceScreen({ site }: { site: SiteConfig }) {
  return (
    <main className="maintenance-page">
      <div className="maintenance-card">
        <p className="maintenance-kicker">{site.siteShortName}</p>
        <div className="maintenance-mark" aria-hidden="true">
          <span />
        </div>
        <h1 className="maintenance-title">{site.maintenanceTitle || "We'll be right back."}</h1>
        <p className="maintenance-text">{site.maintenanceMessage}</p>
        {site.maintenanceEta ? <p className="maintenance-eta">Estimated return: <strong>{site.maintenanceEta}</strong></p> : null}
        <div className="maintenance-actions">
          <a className="btn btn-primary" href={site.discordUrl} target="_blank" rel="noopener noreferrer">Join Discord for updates</a>
          <Link className="btn btn-secondary" href="/changelog">Changelog</Link>
        </div>
        <p className="maintenance-foot">Status: updating the website. Your account/data is safe.</p>
      </div>
    </main>
  );
}
