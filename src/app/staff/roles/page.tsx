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
      <main className="doc-page">
        <div className="container doc-narrow">
          <div className="doc-hero">
            <p className="section-kicker"><Link href="/staff" style={{ color: "inherit", textDecoration: "none" }}>Staff</Link></p>
            <h1 className="doc-title">Roles &amp; permissions</h1>
            <p className="doc-lead">Default roles are seeded. Owner (sejed.dev) is locked.</p>
          </div>
          {!session || !can ? (
            <div className="docs-body"><section className="docs-section"><p className="docs-text">You don&apos;t have access to manage roles.</p></section></div>
          ) : (
            <div className="docs-body">
              {((roles ?? []) as RoleRow[]).map((r) => (
                <section className="docs-section" key={r.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
                    <div>
                      <p className="docs-section-kicker" style={{ marginBottom: 8 }}>{r.is_system ? "System role" : "Role"}</p>
                      <h2 className="docs-heading" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 999, background: r.color, display: "inline-block" }} />
                        {r.name}
                        {r.locked ? <span className="perm-chip" style={{ marginLeft: 4 }}>Locked</span> : null}
                      </h2>
                      <p className="docs-text">{r.description || "No description"}</p>
                    </div>
                    <div className="docs-text" style={{ margin: 0 }}>{(r.staff_role_permissions ?? []).length} permissions</div>
                  </div>
                  <div className="perm-chips">
                    {(r.staff_role_permissions ?? []).map((p) => <span className="perm-chip" key={p.permission_key}>{p.permission_key}</span>)}
                    {(r.staff_role_permissions ?? []).length === 0 ? <span className="docs-text" style={{ margin: 0 }}>No permissions</span> : null}
                  </div>
                </section>
              ))}
              <section className="docs-section">
                <p className="docs-section-kicker">Note</p>
                <p className="docs-text" style={{ marginBottom: 0 }}>Role create/edit/assignment UI can be added next. The DB, permissions, and locked-owner protection are already in place.</p>
              </section>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
