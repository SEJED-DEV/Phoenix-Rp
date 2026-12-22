import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { listForms } from "@/lib/applications-db";

export const metadata = { title: "Apply" };

export default async function ApplyHubPage() {
  const db = createAdminClient();
  const forms = db ? await listForms(db, true) : [];

  return (
    <main className="site-main apply-page">
      <section className="section">
        <div className="container apply-shell">
          <div className="section-head">
            <p className="eyebrow">Applications</p>
            <h1 className="section-title">Apply to Phoenix RP</h1>
            <p className="section-lead">Choose an application below. Sign in with Discord, answer carefully, and our staff will review it.</p>
          </div>

          {forms.length === 0 ? (
            <div className="card app-state"><p className="app-state-msg">No applications are open right now.</p></div>
          ) : (
            <div className="apply-grid">
              {forms.map((form) => (
                <Link key={form.id} href={`/apply/${form.slug}`} className="card apply-card">
                  <p className="eyebrow">{form.active ? "Open" : "Closed"}</p>
                  <h2 className="apply-card-title">{form.title}</h2>
                  <p className="panel-muted">{form.subtitle || "Application form"}</p>
                  <span className="btn btn-secondary app-card-cta">Open application</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
