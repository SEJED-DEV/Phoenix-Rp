import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RolesManager, type RoleRow } from "@/components/RolesManager";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function StaffRolesPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const can = !!access?.permissions.includes(PERMISSIONS.ROLES_MANAGE);
  if (!session || !can) notFound();
  const db = createAdminClient();
  let roles: RoleRow[] = [];
  if (db) {
    const q1 = "id,name,color,icon,description,locked,is_system,staff_role_permissions(permission_key)";
    const q2 = "id,name,color,description,locked,is_system,staff_role_permissions(permission_key)";
    const r = await db.from("staff_roles").select(q1).order("name");
    const data = r.error ? (await db.from("staff_roles").select(q2).order("name")).data : r.data;
    type Row = { id: string; name: string; color: string; icon?: string | null; description?: string | null; locked: boolean; is_system: boolean; staff_role_permissions?: { permission_key: string }[] | null };
    roles = ((data ?? []) as unknown as Row[]).map((x) => ({
      id: x.id,
      name: x.name,
      color: x.color || "#8aa0b8",
      icon: x.icon ?? (x.name === "Owner" ? "crown" : x.name === "Admin" ? "shield" : "user"),
      description: x.description || "",
      locked: !!x.locked,
      is_system: !!x.is_system,
      permissions: (x.staff_role_permissions ?? []).map((p) => p.permission_key),
    }));
  }

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="cc-hero">
            <div>
              <p className="eyebrow"><Link href="/staff" style={{ color: "inherit", textDecoration: "none" }}>Staff / Control Center</Link></p>
              <h1 className="page-title">Roles & <span className="text-accent">permissions</span></h1>
              <p className="page-lead">Create and edit roles, icons, colors, and permissions. The Owner role is locked.</p>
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
