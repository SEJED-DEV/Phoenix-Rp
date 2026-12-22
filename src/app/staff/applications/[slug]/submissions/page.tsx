import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { ALL_PERMISSIONS, PERMISSIONS } from "@/lib/staff/constants";
import { getUserAccess } from "@/lib/staff/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFormBySlug, listSubmissions } from "@/lib/applications-db";
import { ApplicationReview } from "@/components/ApplicationReview";

export const metadata = { title: "Application Submissions" };
type Props = { params: Promise<{ slug: string }> };

export default async function ApplicationSubmissionsPage({ params }: Props) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const permissions = access?.permissions ?? [];
  const canView = permissions.includes(PERMISSIONS.PANEL_ACCESS) && permissions.some((p) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_VIEW, PERMISSIONS.APPLICATIONS_REVIEW].includes(p as typeof PERMISSIONS.APPLICATIONS_MANAGE));
  if (!session || !canView) notFound();
  const { slug } = await params;
  const db = createAdminClient();
  if (!db) notFound();
  const form = await getFormBySlug(db, slug);
  if (!form) notFound();
  const submissions = await listSubmissions(db, form.id);
  const canReview = permissions.includes(PERMISSIONS.APPLICATIONS_MANAGE) || permissions.includes(PERMISSIONS.APPLICATIONS_REVIEW);
  const fullStaffPermissions = ALL_PERMISSIONS.every((permission) => permissions.includes(permission));
  const applicantIds = [...new Set(submissions.map((item) => item.discordId))];
  const applicantAccess = await Promise.all(applicantIds.map(async (discordId) => ({ discordId, access: await getUserAccess(discordId) })));
  const staffApplicantIds = applicantAccess.filter((item) => item.access.isStaff).map((item) => item.discordId);
  const pending = submissions.filter((item) => item.status === "pending").length;
  return <main className="staff-page"><div className="container section-stack staff-page-inner">
    <section className="cc-hero"><div>
      <p className="eyebrow"><Link href="/staff/applications">Application Center</Link> / <Link href={`/staff/applications/${slug}`}>{form.title}</Link> / Submissions</p>
      <h1 className="page-title">{form.title} <span className="text-accent">Submissions</span></h1>
      <p className="page-lead">Review applicant answers, score submissions, and record decisions.</p>
      <nav className="app-admin-tabs" aria-label="Application pages">
        <Link className="btn btn-small btn-ghost" href={`/staff/applications/${slug}`}>Overview</Link>
        <Link className="btn btn-small btn-primary" href={`/staff/applications/${slug}/submissions`}>Submissions{pending ? ` · ${pending} pending` : ""}</Link>
        <Link className="btn btn-small btn-ghost" href={`/staff/applications/${slug}/config`}>Configuration</Link>
      </nav>
    </div></section>
    <section className="card cc-panel"><ApplicationReview form={form} submissions={submissions} canReview={canReview} currentUserId={session.userId} fullStaffPermissions={fullStaffPermissions} staffApplicantIds={staffApplicantIds} /></section>
  </div></main>;
}
