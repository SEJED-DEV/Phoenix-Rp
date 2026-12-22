import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFormBySlug, listSubmissions } from "@/lib/applications-db";
import { fetchDiscordRoles } from "@/lib/discord-roles";
import { ApplicationsManager } from "@/components/ApplicationsManager";

export const metadata = { title: "Application Form" };

type Props = { params: Promise<{ slug: string }> };

export default async function StaffApplicationDetailPage({ params }: Props) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const canAccess = !!access?.permissions.includes(PERMISSIONS.PANEL_ACCESS) && !!access.permissions.some((permission) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_VIEW, PERMISSIONS.APPLICATIONS_REVIEW, PERMISSIONS.APPLICATIONS_QUESTIONS, PERMISSIONS.APPLICATIONS_ELIGIBILITY, PERMISSIONS.APPLICATIONS_FORMS].includes(permission as typeof PERMISSIONS.APPLICATIONS_MANAGE));
  if (!session || !canAccess) notFound();

  const { slug } = await params;
  const db = createAdminClient();
  if (!db) notFound();
  const [form, roles] = await Promise.all([getFormBySlug(db, slug), fetchDiscordRoles()]);
  if (!form) notFound();
  const canViewSubmissions = !!access?.permissions.some((permission) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_VIEW, PERMISSIONS.APPLICATIONS_REVIEW].includes(permission as typeof PERMISSIONS.APPLICATIONS_MANAGE));
  const canReviewSubmissions = !!access?.permissions.some((permission) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_REVIEW].includes(permission as typeof PERMISSIONS.APPLICATIONS_MANAGE));
  const canEditQuestions = !!access?.permissions.some((permission) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_QUESTIONS].includes(permission as typeof PERMISSIONS.APPLICATIONS_MANAGE));
  const canManageEligibility = !!access?.permissions.some((permission) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_ELIGIBILITY].includes(permission as typeof PERMISSIONS.APPLICATIONS_MANAGE));
  const canManageForms = !!access?.permissions.some((permission) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_FORMS].includes(permission as typeof PERMISSIONS.APPLICATIONS_MANAGE));
  const submissions = canViewSubmissions ? await listSubmissions(db, form.id) : [];

  return (
      <main className="staff-page">
        <div className="container section-stack staff-page-inner">
          <section className="cc-hero">
            <div>
              <p className="eyebrow"><Link href="/staff/applications" style={{ color: "inherit", textDecoration: "none" }}>Application Center &larr;</Link> / {form.slug}</p>
              <h1 className="page-title">{form.title}</h1>
              <p className="page-lead">{form.subtitle || "Edit questions and review submissions."}</p>
            </div>
          </section>

          <section className="card cc-panel">
            <ApplicationsManager form={form} submissions={submissions} discordRoles={roles.roles} canViewSubmissions={canViewSubmissions} canReviewSubmissions={canReviewSubmissions} canEditQuestions={canEditQuestions} canManageEligibility={canManageEligibility} canManageForms={canManageForms} />
          </section>
        </div>
      </main>
    );
}
