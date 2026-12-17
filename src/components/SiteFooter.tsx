"use client";

import Link from "next/link";
import { useSiteConfig } from "./SiteConfigProvider";

export function SiteFooter() {
  const site = useSiteConfig();
  const year = site.footerYear;
  const name = site.siteName;
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-top">
          <div>
            <p className="footer-name">{site.siteName}</p>
            <p className="footer-tag">{site.tagline}</p>
          </div>

          <nav className="footer-links" aria-label={site.uiLabels.footerNav}>
            <a href={site.discordUrl} target="_blank" rel="noopener noreferrer">
              {site.uiLabels.discord}
            </a>
            <a href={site.connectUrl} target="_blank" rel="noopener noreferrer">
              {site.uiLabels.connect}
            </a>
            <Link href="/docs">{site.uiLabels.docs}</Link>
            <Link href="/changelog">{site.uiLabels.changelog}</Link>
            <Link href="/privacy">{site.uiLabels.privacy}</Link>
            <Link href="/terms">{site.uiLabels.terms}</Link>
          </nav>
        </div>

        <p className="footer-copy">
          © {year} {name}. Not affiliated with Rockstar Games or Take-Two.
          {" "}Built by{" "}
          <a href="https://sejed.dev" target="_blank" rel="noopener noreferrer">
            sejed.dev
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
