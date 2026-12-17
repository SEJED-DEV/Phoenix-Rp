import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import Link from "next/link";

type RoleRow = { id: string; name: string; color: string; description: string; locked: boolean; is_system: boolean; staff_role_permissions: { permission_key: string }[] };

export default async function StaffRolesPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const can = !!access?.permissions.includes(PERMISSIONS.ROLES_MANAGE);
  const db = createAdminClient();
  const { data: roles } = (can && db)
    ? await db.from("staff_roles").select("id,name,color,description,locked,is_system,staff_role_permissions(permission_key)").order("name")
    : { data: [] as RoleRow[] };

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="page-hero">
            <p className="eyebrow"><Link href="/staff" className="link-muted">Staff</Link> / Roles</p>
            <h1 className="page-title">Roles & <span className="text-accent">permissions</span></h1>
            <p className="page-lead">Default roles are seeded. Owner (sejed.dev) is locked.</p>
          </section>
          {!session || !can ? (
            <div className="card panel-card"><p className="panel-muted">You don&apos;t have access to manage roles.</p></div>
          ) : (
            <div className="panel-list">
              {((roles ?? []) as RoleRow[]).map((r) => (
                <div className="card panel-card" key={r.id}>
                  <div className="panel-list-row">
                    <div>
                      <div className="panel-list-title"><span className="role-dot" style={{ background: r.color }} />{r.name} {r.locked ? <span className="panel-badge">Locked</span> : null}</div>
                      <p className="panel-muted">{r.description || "No description"}</p>
                    </div>
                    <div className="panel-muted">{(r.staff_role_permissions ?? []).length} perms</div>
                  </div>
                  <div className="perm-chips">
                    {(r.staff_role_permissions ?? []).map((p) => <span className="perm-chip" key={p.permission_key}>{p.permission_key}</span>)}
                    {(r.staff_role_permissions ?? []).length === 0 ? <span className="panel-muted">No permissions</span> : null}
                  </div>
                </div>
              ))}
              <div className="card panel-card">
                <p className="panel-muted">Role editing UI (create/edit/assign permissions) is backed by DB and permissions; this first pass ships the Control Center, role visibility, member listing, notifications, profile, and PWA/push foundations. Management actions can be added next without schema changes.</p>
              </div>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
