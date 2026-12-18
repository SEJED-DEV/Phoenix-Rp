import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RoleIcon } from "@/components/RoleIcon";
import Link from "next/link";

type RoleRow = { id: string; name: string; color: string; icon: string | null; description: string; locked: boolean; is_system: boolean; staff_role_permissions: { permission_key: string }[] };

export default async function StaffRolesPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const can = !!access?.permissions.includes(PERMISSIONS.ROLES_MANAGE);
  const db = createAdminClient();
  let roles: RoleRow[] = [];
  if (can && db) {
    const q1 = "id,name,color,icon,description,locked,is_system,staff_role_permissions(permission_key)";
    const q2 = "id,name,color,description,locked,is_system,staff_role_permissions(permission_key)";
    const r = await db.from("staff_roles").select(q1).order("name");
    const data = r.error ? (await db.from("staff_roles").select(q2).order("name")).data : r.data;
    roles = ((data ?? []) as unknown as RoleRow[]).map((x) => ({ ...x, icon: (x as RoleRow).icon ?? (x.name === "Owner" ? "crown" : x.name === "Admin" ? "shield" : "user") }));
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
              <p className="page-lead">Each role has an icon, color, and permission set. The Owner role is locked.</p>
            </div>
          </section>

          {!session || !can ? (
            <section className="card cc-panel"><p className="panel-muted">You don&apos;t have access to manage roles.</p></section>
          ) : (
            <div className="cc-grid">
              {((roles ?? []) as RoleRow[]).map((r) => (
                <section className="card cc-panel" key={r.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
                    <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                      <div className="cc-role-icon" style={{ color: r.color, borderColor: `color-mix(in srgb, ${r.color} 35%, transparent)`, background: `color-mix(in srgb, ${r.color} 12%, transparent)` }}>
                        <RoleIcon name={r.icon || "user"} size={18} />
                      </div>
                      <div>
                        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                          <h2 className="card-title" style={{ margin: 0 }}>{r.name}</h2>
                          {r.locked ? <span className="perm-chip">Locked</span> : null}
                          {r.is_system ? <span className="perm-chip">System</span> : null}
                        </div>
                        <p className="panel-muted" style={{ marginTop: 8 }}>{r.description || "No description"}</p>
                      </div>
                    </div>
                    <div className="panel-muted">{(r.staff_role_permissions ?? []).length} permissions</div>
                  </div>
                  <div className="perm-chips" style={{ marginTop: 14 }}>
                    {(r.staff_role_permissions ?? []).map((p) => <span className="perm-chip" key={p.permission_key}>{p.permission_key}</span>)}
                    {(r.staff_role_permissions ?? []).length === 0 ? <span className="panel-muted">No permissions</span> : null}
                  </div>
                </section>
              ))}
              <section className="card cc-panel">
                <p className="section-kicker">Note</p>
                <h2 className="card-title" style={{ marginTop: 8 }}>Role editing</h2>
                <p className="panel-muted">Role create/edit/icon assignment UI can be added next. The database, icon field, permissions, and locked-owner protection are already in place.</p>
              </section>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
