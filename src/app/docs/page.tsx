import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DocsContent } from "@/components/DocsContent";

export const metadata: Metadata = {
  title: "Docs",
  description:
    "User guide and developer documentation for the Tunisian Phoenix RP website.",
};

export default function DocsPage() {
  return (
    <>
      <SiteHeader />
      <main className="doc-page">
        <div className="container">
          <div className="doc-hero">
            <p className="section-kicker">Documentation</p>
            <h1 className="doc-title">Docs</h1>
            <p className="doc-lead">
              Everything you need to know about Tunisian Phoenix RP and this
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
