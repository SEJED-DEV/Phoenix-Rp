"use client";

import { useState } from "react";
import { useSiteConfig } from "@/components/SiteConfigProvider";
import type { DocSection } from "@/lib/site-config";

type DocTab = "rules" | "tutorial";

export function DocsContent() {
  const site = useSiteConfig();
  const [activeTab, setActiveTab] = useState<DocTab>("rules");
  const [activeSection, setActiveSection] = useState(0);
  const sections: DocSection[] = activeTab === "rules" ? site.rules : site.tutorials;
  const current = sections[activeSection] ?? sections[0];

  return (
    <main className="page-main">
      <div className="container section-stack">
        <section className="page-hero docs-hero">
          <p className="eyebrow">{site.uiLabels.docs}</p>
          <h1 className="page-title">Docs & <span className="text-accent">Guides</span></h1>
          <p className="page-lead">Everything you need to know about {site.siteName} — rules, guides, and how to get started.</p>

          <div className="docs-toggle" role="radiogroup" aria-label="Documentation type">
            <button
              type="button"
              role="radio"
              aria-checked={activeTab === "rules"}
              className={`docs-toggle-btn ${activeTab === "rules" ? "active" : ""}`}
              onClick={() => { setActiveTab("rules"); setActiveSection(0); }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M12 3 20 6v6c0 5-3.4 7.4-8 9-4.6-1.6-8-4-8-9V6l8-3Z" />
                <path d="m9 12 2 2 4-5" />
              </svg>
              {site.uiLabels.rules}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={activeTab === "tutorial"}
              className={`docs-toggle-btn ${activeTab === "tutorial" ? "active" : ""}`}
              onClick={() => { setActiveTab("tutorial"); setActiveSection(0); }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
              </svg>
              {site.uiLabels.tutorial}
            </button>
          </div>
        </section>

        <div className="docs-layout">
          <aside className="docs-sidebar" aria-label="Sections">
            <nav className="docs-nav">
              {sections.map((section, i) => (
                <button
                  key={`${activeTab}-${i}`}
                  type="button"
                  className={`docs-nav-item ${i === activeSection ? "active" : ""}`}
                  onClick={() => setActiveSection(i)}
                >
                  <span className="docs-nav-number">{String(i + 1).padStart(2, "0")}</span>
                  <span className="docs-nav-label">{section.title}</span>
                </button>
              ))}
            </nav>
          </aside>

          <div className="docs-content card panel-card">
            {current ? (
              <div className="docs-section" key={`${activeTab}-${activeSection}`}>
                <div className="docs-section-header">
                  <span className="docs-section-number">{String(activeSection + 1).padStart(2, "0")}</span>
                  <h2 className="docs-section-title">{current.title}</h2>
                </div>
                <div className="docs-rules">
                  {current.content.map((item, j) => (
                    <div className="docs-rule" key={j}>
                      <div className="docs-rule-marker">
                        <span className="docs-rule-num">{j + 1}</span>
                      </div>
                      <p className="docs-rule-text">{item}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="notif-empty" style={{ padding: "40px 0" }}>
                <span className="notif-empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="28" height="28"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" /></svg></span>
                <span className="notif-empty-title">No content yet</span>
                <span className="notif-empty-text">This section will appear once content is added in site settings.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
