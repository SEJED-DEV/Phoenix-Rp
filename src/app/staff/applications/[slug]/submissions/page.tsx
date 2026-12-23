import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ALL_PERMISSIONS, getLockedOwnerDiscordId, PERMISSIONS } from "@/lib/staff/constants";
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
  const reviewerIsAdmin = session.userId === getLockedOwnerDiscordId() || (access?.roles ?? []).some((role) => /admin/i.test(role.name));
  const fullStaffPermissions = reviewerIsAdmin && ALL_PERMISSIONS.every((permission) => permissions.includes(permission));
  const applicantIds = [...new Set(submissions.map((item) => item.discordId))];
  const staffApplicantIds = new Set<string>(applicantIds.filter((discordId) => discordId === getLockedOwnerDiscordId()));
  if (applicantIds.length) {
    const roleResult = await db.from("staff_user_roles")
      .select("discord_id,staff_roles(is_active,staff_role_permissions(permission_key))")
      .in("discord_id", applicantIds);
    if (roleResult.error) {
      // Fail closed in the UI: treat every applicant as staff until role status can be verified.
      applicantIds.forEach((discordId) => staffApplicantIds.add(discordId));
    } else {
      const roleRows = (roleResult.data ?? []) as unknown as Array<{ discord_id: string; staff_roles: { is_active?: boolean | null; staff_role_permissions?: Array<{ permission_key: string }> | null } | null }>;
      roleRows.forEach((row) => {
        if (row.staff_roles?.is_active !== false && (row.staff_roles?.staff_role_permissions ?? []).some((permission) => permission.permission_key === PERMISSIONS.PANEL_ACCESS)) {
          staffApplicantIds.add(row.discord_id);
        }
      });
    }
  }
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
    <section className="card cc-panel"><ApplicationReview form={form} submissions={submissions} canReview={canReview} currentUserId={session.userId} fullStaffPermissions={fullStaffPermissions} staffApplicantIds={[...staffApplicantIds]} /></section>
  </div></main>;
}
