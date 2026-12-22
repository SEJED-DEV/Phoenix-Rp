import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFormBySlug } from "@/lib/applications-db";
import { fetchDiscordRoles } from "@/lib/discord-roles";
import { ApplicationFormEditor } from "@/components/ApplicationFormEditor";

export const metadata = { title: "Application Configuration" };
type Props = { params: Promise<{ slug: string }> };

export default async function ApplicationConfigPage({ params }: Props) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const permissions = access?.permissions ?? [];
  const canAccess = permissions.includes(PERMISSIONS.PANEL_ACCESS) && permissions.some((p) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_QUESTIONS, PERMISSIONS.APPLICATIONS_ELIGIBILITY, PERMISSIONS.APPLICATIONS_FORMS].includes(p as typeof PERMISSIONS.APPLICATIONS_MANAGE));
  if (!session || !canAccess) notFound();
  const { slug } = await params;
  const db = createAdminClient();
  if (!db) notFound();
  const [form, roles] = await Promise.all([getFormBySlug(db, slug), fetchDiscordRoles()]);
  if (!form) notFound();
  const canEditQuestions = permissions.includes(PERMISSIONS.APPLICATIONS_MANAGE) || permissions.includes(PERMISSIONS.APPLICATIONS_QUESTIONS);
  const canManageEligibility = permissions.includes(PERMISSIONS.APPLICATIONS_MANAGE) || permissions.includes(PERMISSIONS.APPLICATIONS_ELIGIBILITY);
  const canManageForms = permissions.includes(PERMISSIONS.APPLICATIONS_MANAGE) || permissions.includes(PERMISSIONS.APPLICATIONS_FORMS);
  return <main className="staff-page"><div className="container section-stack staff-page-inner">
    <section className="cc-hero"><div>
      <p className="eyebrow"><Link href="/staff/applications">Application Center</Link> / <Link href={`/staff/applications/${slug}`}>{form.title}</Link> / Configuration</p>
      <h1 className="page-title">{form.title} <span className="text-accent">Configuration</span></h1>
      <p className="page-lead">Manage form content, questions, eligibility rules, and availability.</p>
      <nav className="app-admin-tabs" aria-label="Application pages">
        <Link className="btn btn-small btn-ghost" href={`/staff/applications/${slug}`}>Overview</Link>
        <Link className="btn btn-small btn-ghost" href={`/staff/applications/${slug}/submissions`}>Submissions</Link>
        <Link className="btn btn-small btn-primary" href={`/staff/applications/${slug}/config`}>Configuration</Link>
      </nav>
    </div></section>
    <section className="card cc-panel"><ApplicationFormEditor form={form} discordRoles={roles.roles} canEditQuestions={canEditQuestions} canManageEligibility={canManageEligibility} canManageForms={canManageForms} /></section>
  </div></main>;
}
