import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFormBySlug, listSubmissions } from "@/lib/applications-db";
import { fetchDiscordRoles } from "@/lib/discord-roles";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { ApplicationsManager } from "@/components/ApplicationsManager";

export const metadata = { title: "Application Form" };

type Props = { params: Promise<{ slug: string }> };

export default async function StaffApplicationDetailPage({ params }: Props) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const canManage = !!access?.permissions.includes(PERMISSIONS.PANEL_ACCESS) && !!access.permissions.includes(PERMISSIONS.APPLICATIONS_MANAGE);
  if (!session || !canManage) notFound();

  const { slug } = await params;
  const db = createAdminClient();
  if (!db) notFound();
  const [form, roles] = await Promise.all([getFormBySlug(db, slug), fetchDiscordRoles()]);
  if (!form) notFound();
  const submissions = await listSubmissions(db, form.id);

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="cc-hero">
            <div>
              <p className="eyebrow"><Link href="/staff/applications" style={{ color: "inherit", textDecoration: "none" }}>Application Center &larr;</Link> / {form.slug}</p>
              <h1 className="page-title">{form.title}</h1>
              <p className="page-lead">{form.subtitle || "Edit questions and review submissions."}</p>
            </div>
          </section>

          <section className="card cc-panel">
            <ApplicationsManager form={form} submissions={submissions} discordRoles={roles.roles} />
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
