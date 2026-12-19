import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { listStaffRoles } from "@/lib/staff/roles";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RolesManager } from "@/components/RolesManager";

export default async function StaffSettingsPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const canManage = !!access?.permissions.includes(PERMISSIONS.ROLES_MANAGE);
  if (!session || !canManage || !isOwner(session.userId)) notFound();

  const db = createAdminClient();
  const roles = db ? await listStaffRoles(db) : [];

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="cc-hero">
            <div>
              <p className="eyebrow"><Link href="/staff" style={{ color: "inherit", textDecoration: "none" }}>Staff / Control Center</Link></p>
              <h1 className="page-title">Owner <span className="text-accent">settings</span></h1>
              <p className="page-lead">Manage roles and permissions. This area is only available to the locked owner account.</p>
            </div>
          </section>
          {!db ? (
            <section className="card cc-panel"><p className="panel-muted">Database is not configured.</p></section>
          ) : (
            <RolesManager initialRoles={roles} />
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
