import type { Metadata } from "next";
import { getSiteConfig } from "@/lib/site";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DocsContent } from "@/components/DocsContent";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteConfig();
  return {
    title: "Docs",
    description: `User guide and developer documentation for the ${site.siteName} website.`,
  };
}

export default async function DocsPage() {
  const site = await getSiteConfig();
  return (
    <>
      <SiteHeader />
      <main className="doc-page">
        <div className="container">
          <div className="doc-hero">
            <p className="section-kicker">Documentation</p>
            <h1 className="doc-title">Docs</h1>
            <p className="doc-lead">
              Everything you need to know about {site.siteName} and this
              website — whether you&apos;re a player or a developer.
            </p>
          </div>
          <DocsContent />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
