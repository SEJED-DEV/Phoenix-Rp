import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFormBySlug, getSubmission } from "@/lib/applications-db";

type Props = { params: Promise<{ slug: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return { title: `Application · ${slug}` };
}

export default async function ApplicationSubmissionDetailPage({ params }: Props) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const canView = !!access?.permissions.includes(PERMISSIONS.PANEL_ACCESS) && !!access.permissions.some((permission) =>
    [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_VIEW, PERMISSIONS.APPLICATIONS_REVIEW].includes(permission as typeof PERMISSIONS.APPLICATIONS_MANAGE)
  );
  if (!session || !canView) notFound();

  const { slug, id } = await params;
  const db = createAdminClient();
  if (!db) notFound();
  const [form, submission] = await Promise.all([getFormBySlug(db, slug), getSubmission(db, id)]);
  if (!form || !submission || submission.formId !== form.id) notFound();

  const statusLabel = submission.status.replace("_", " ");
  return <main className="staff-page"><div className="container section-stack staff-page-inner">
    <section className="cc-hero"><div>
      <p className="eyebrow"><Link href="/staff/logs">Logs</Link> / <Link href="/staff/applications">Application Center</Link> / <Link href={`/staff/applications/${slug}/submissions`}>{form.title} submissions</Link></p>
      <h1 className="page-title">Submitted <span className="text-accent">application</span></h1>
      <p className="page-lead">Individual submission from {submission.username}.</p>
    </div></section>
    <section className="card cc-panel">
      <div className="logs-applicant-meta"><div><span>Applicant</span><strong>{submission.username}</strong></div><div><span>Discord ID</span><strong>{submission.discordId}</strong></div><div><span>Status</span><strong>{statusLabel}</strong></div><div><span>Submitted</span><strong>{new Date(submission.createdAt).toLocaleString()}</strong></div></div>
      {form.fields.map((field, index) => <article className="logs-application-answer" key={field.key}>
        <p className="section-kicker">Question {String(index + 1).padStart(2, "0")}</p>
        <h2>{field.labelEn}</h2>
        <p>{submission.answers[field.key] || "No answer provided."}</p>
      </article>)}
      {submission.reviewNote ? <div className="logs-application-answer"><p className="section-kicker">Review note</p><p>{submission.reviewNote}</p></div> : null}
      <div style={{ marginTop: 20 }}><Link className="btn btn-secondary" href={`/staff/applications/${slug}/submissions`}>Back to submissions</Link></div>
    </section>
  </div></main>;
}
