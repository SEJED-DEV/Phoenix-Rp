import type { Metadata } from "next";
import { getSiteConfig } from "@/lib/site";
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
      <main className="doc-page">
        <div className="container">
          <div className="doc-hero">
            <p className="section-kicker">Documentation</p>
            <h1 className="doc-title">Docs</h1>
            <p className="doc-lead">
              Step-by-step help for players, applicants, and staff. Choose the Developer docs tab only when you need technical setup or architecture details.
            </p>
          </div>
          <DocsContent />
        </div>
      </main>
    </>
  );
}
