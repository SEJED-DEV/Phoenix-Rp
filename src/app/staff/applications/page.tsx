import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { listFormCounts, listForms } from "@/lib/applications-db";
import { ApplicationCreateForm } from "@/components/ApplicationsManager";

export const metadata = { title: "Application Center" };

export default async function StaffApplicationsPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const canView = !!access?.permissions.includes(PERMISSIONS.PANEL_ACCESS) && !!access.permissions.some((permission) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_VIEW, PERMISSIONS.APPLICATIONS_REVIEW, PERMISSIONS.APPLICATIONS_QUESTIONS, PERMISSIONS.APPLICATIONS_ELIGIBILITY, PERMISSIONS.APPLICATIONS_FORMS].includes(permission as typeof PERMISSIONS.APPLICATIONS_MANAGE));
  const canCreate = !!access?.permissions.some((permission) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_FORMS].includes(permission as typeof PERMISSIONS.APPLICATIONS_MANAGE));
  if (!session || !canView) notFound();

  const db = createAdminClient();
  const [forms, counts] = db ? await Promise.all([listForms(db), listFormCounts(db)]) : [[], {}];

  return (
      <main className="staff-page">
        <div className="container section-stack staff-page-inner">
          <section className="cc-hero">
            <div>
              <p className="eyebrow"><Link href="/staff" style={{ color: "inherit", textDecoration: "none" }}>Staff &larr;</Link> / Application Center</p>
              <h1 className="page-title">Application <span className="text-accent">Center</span></h1>
              <p className="page-lead">Edit forms, configure eligibility, and review scored submissions.</p>
            </div>
          </section>

          <section className="card cc-panel">
            <div className="cc-panel-head">
              <div>
                <p className="section-kicker">Forms</p>
                <h2 className="card-title" style={{ marginTop: 8 }}>Application forms</h2>
              </div>
            </div>
            {forms.length === 0 ? (
              <p className="panel-muted">No application forms yet.</p>
            ) : (
              <div className="apply-grid">
                {forms.map((form) => {
                  const c = counts[form.id] ?? { pending: 0, approved: 0, denied: 0, on_hold: 0 };
                  return (
                    <Link key={form.id} href={`/staff/applications/${form.slug}`} className="card apply-card">
                      <p className="eyebrow">{form.active ? "Open" : "Closed"}</p>
                      <h3 className="apply-card-title">{form.title}</h3>
                      <p className="panel-muted">/{form.slug} · {form.fields.length} fields</p>
                      <p className="app-admin-meta">Pending {c.pending} · On hold {c.on_hold} · Approved {c.approved} · Denied {c.denied}</p>
                      <span className="btn btn-secondary app-card-cta">Open</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {canCreate ? <section className="card cc-panel">
            <p className="section-kicker">New</p>
            <h2 className="card-title" style={{ marginTop: 8 }}>Create a form</h2>
            <ApplicationCreateForm />
          </section> : null}
        </div>
      </main>
    );
}
