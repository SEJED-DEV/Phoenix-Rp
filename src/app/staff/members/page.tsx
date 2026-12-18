import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS, LOCKED_OWNER_DISCORD_ID } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RoleIcon } from "@/components/RoleIcon";
import Link from "next/link";

type MemberRow = { discord_id: string; username: string; avatar: string; last_login_at: string; staff_user_roles: { staff_roles: { name: string; color: string; icon: string | null; locked: boolean } | null }[] };

export default async function StaffMembersPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const can = !!access?.permissions.includes(PERMISSIONS.MEMBERS_MANAGE);
  const db = createAdminClient();
  const { data: members } = (can && db)
    ? await db.from("profiles").select("discord_id,username,avatar,last_login_at,staff_user_roles(staff_roles(name,color,icon,locked))").order("last_login_at", { ascending: false }).limit(100)
    : { data: [] as MemberRow[] };

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="cc-hero">
            <div>
              <p className="eyebrow"><Link href="/staff" style={{ color: "inherit", textDecoration: "none" }}>Staff / Control Center</Link></p>
              <h1 className="page-title">Community <span className="text-accent">members</span></h1>
              <p className="page-lead">Members appear here after Discord login. Roles and icons are shown per member.</p>
            </div>
          </section>

          {!session || !can ? (
            <section className="card cc-panel"><p className="panel-muted">You don&apos;t have access to manage members.</p></section>
          ) : (
            <section className="card cc-panel">
              <p className="section-kicker">Logged in</p>
              <h2 className="card-title" style={{ marginTop: 8 }}>Members</h2>
              <div className="cc-list" style={{ marginTop: 8 }}>
                {((members ?? []) as MemberRow[]).map((m) => {
                  const roles = (m.staff_user_roles ?? []).map((x) => x.staff_roles).filter((r): r is { name: string; color: string; icon: string | null; locked: boolean } => !!r);
                  const locked = m.discord_id === LOCKED_OWNER_DISCORD_ID;
                  return (
                    <div key={m.discord_id} className="cc-list-row">
                      <div className="cc-list-main" style={{ alignItems: "flex-start" }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.avatar || "/images/logo.webp"} alt="" width={42} height={42} className="cc-list-avatar" style={{ width: 42, height: 42, borderRadius: 12 }} />
                        <div>
                          <div className="cc-list-title" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                            {m.username}
                            {locked ? <span className="perm-chip">Locked Owner</span> : null}
                          </div>
                          <div className="cc-list-sub">{m.discord_id}</div>
                          <div className="perm-chips" style={{ marginTop: 8 }}>
                            {roles.map((r) => (
                              <span className="perm-chip role-chip" key={r.name} style={{ borderColor: `color-mix(in srgb, ${r.color} 45%, transparent)`, color: "var(--ink)" }}>
                                <span className="role-chip-icon" style={{ color: r.color }}><RoleIcon name={r.icon || "user"} size={12} /></span>
                                {r.name}
                              </span>
                            ))}
                            {roles.length === 0 ? <span className="panel-muted">No roles</span> : null}
                          </div>
                        </div>
                      </div>
                      <div className="cc-list-meta">{m.last_login_at ? new Date(m.last_login_at).toLocaleString() : ""}</div>
                    </div>
                  );
                })}
                {(members ?? []).length === 0 ? <p className="panel-muted">No members have logged in yet.</p> : null}
              </div>
            </section>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
