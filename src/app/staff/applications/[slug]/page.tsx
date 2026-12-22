import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFormBySlug, listSubmissions } from "@/lib/applications-db";

export const metadata = { title: "Application Overview" };
type Props = { params: Promise<{ slug: string }> };

export default async function StaffApplicationOverviewPage({ params }: Props) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const permissions = access?.permissions ?? [];
  const canAccess = permissions.includes(PERMISSIONS.PANEL_ACCESS) && permissions.some((p) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_VIEW, PERMISSIONS.APPLICATIONS_REVIEW, PERMISSIONS.APPLICATIONS_QUESTIONS, PERMISSIONS.APPLICATIONS_ELIGIBILITY, PERMISSIONS.APPLICATIONS_FORMS].includes(p as typeof PERMISSIONS.APPLICATIONS_MANAGE));
  if (!session || !canAccess) notFound();
  const { slug } = await params;
  const db = createAdminClient();
  if (!db) notFound();
  const form = await getFormBySlug(db, slug);
  if (!form) notFound();
  const canView = permissions.includes(PERMISSIONS.APPLICATIONS_MANAGE) || permissions.includes(PERMISSIONS.APPLICATIONS_VIEW) || permissions.includes(PERMISSIONS.APPLICATIONS_REVIEW);
  const submissions = canView ? await listSubmissions(db, form.id) : [];
  const pending = submissions.filter((item) => item.status === "pending").length;
  const onHold = submissions.filter((item) => item.status === "on_hold").length;
  const reviewed = submissions.filter((item) => item.status === "approved" || item.status === "denied").length;
  return <main className="staff-page"><div className="container section-stack staff-page-inner">
    <section className="cc-hero"><div>
      <p className="eyebrow"><Link href="/staff/applications">Application Center</Link> / {form.slug}</p>
      <h1 className="page-title">{form.title}</h1>
      <p className="page-lead">{form.subtitle || "Application management workspace."}</p>
      <nav className="app-admin-tabs" aria-label="Application pages">
        <Link className="btn btn-small btn-primary" href={`/staff/applications/${slug}`}>Overview</Link>
        <Link className="btn btn-small btn-ghost" href={`/staff/applications/${slug}/submissions`}>Submissions{canView && pending ? ` · ${pending} pending` : ""}</Link>
        <Link className="btn btn-small btn-ghost" href={`/staff/applications/${slug}/config`}>Configuration</Link>
      </nav>
    </div></section>
    <section className="staff-overview-grid">
      <article className="card cc-panel"><p className="section-kicker">APPLICATION STATUS</p><h2 className="card-title">{form.active ? "Open for applications" : "Closed"}</h2><p className="panel-muted">Public route: /apply/{form.slug}</p></article>
      <article className="card cc-panel"><p className="section-kicker">PENDING REVIEW</p><h2 className="card-title">{canView ? pending : "—"}</h2><p className="panel-muted">New applications waiting for a decision.</p></article>
      <article className="card cc-panel"><p className="section-kicker">ON HOLD</p><h2 className="card-title">{canView ? onHold : "—"}</h2><p className="panel-muted">Applicants waiting for a staff conversation.</p></article>
      <article className="card cc-panel"><p className="section-kicker">COMPLETED</p><h2 className="card-title">{canView ? reviewed : "—"}</h2><p className="panel-muted">Approved and declined applications.</p></article>
    </section>
    <section className="card cc-panel"><div className="cc-panel-head"><div><p className="section-kicker">WORKSPACE</p><h2 className="card-title">Choose a section</h2></div></div>
      <div className="apply-grid">
        {canView ? <Link href={`/staff/applications/${slug}/submissions`} className="card apply-card"><p className="eyebrow">REVIEW QUEUE</p><h3 className="apply-card-title">Submissions</h3><p className="panel-muted">Read answers, score applicants, approve, decline, or place applications on hold.</p><span className="btn btn-secondary app-card-cta">Open submissions</span></Link> : null}
        {(permissions.includes(PERMISSIONS.APPLICATIONS_MANAGE) || permissions.includes(PERMISSIONS.APPLICATIONS_QUESTIONS) || permissions.includes(PERMISSIONS.APPLICATIONS_ELIGIBILITY) || permissions.includes(PERMISSIONS.APPLICATIONS_FORMS)) ? <Link href={`/staff/applications/${slug}/config`} className="card apply-card"><p className="eyebrow">FORM BUILDER</p><h3 className="apply-card-title">Configuration</h3><p className="panel-muted">Edit questions, descriptions, eligibility rules, and application availability.</p><span className="btn btn-secondary app-card-cta">Configure form</span></Link> : null}
      </div>
    </section>
  </div></main>;
}
