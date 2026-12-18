import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RoleIcon } from "@/components/RoleIcon";
import { PERMISSIONS } from "@/lib/staff/constants";

export default async function StaffPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const isStaff = !!access?.permissions.includes(PERMISSIONS.PANEL_ACCESS);
  const db = createAdminClient();

  let membersCount = 0;
  let rolesCount = 0;
  let unreadCount = 0;
  let recent: { discord_id: string; username: string; avatar: string; last_login_at: string }[] = [];
  let audit: { id: string; action: string; username: string | null; created_at: string; details: Record<string, unknown> }[] = [];

  if (db && session && isStaff) {
    const [membersRes, rolesRes, unreadRes, recentRes, auditRes] = await Promise.all([
      db.from("profiles").select("discord_id", { count: "exact", head: true }),
      db.from("staff_roles").select("id", { count: "exact", head: true }),
      db.from("notifications").select("id", { count: "exact", head: true }).eq("discord_id", session.userId).is("read_at", null),
      db.from("profiles").select("discord_id,username,avatar,last_login_at").order("last_login_at", { ascending: false }).limit(5),
      db.from("audit_logs").select("id,action,username,created_at,details").order("created_at", { ascending: false }).limit(12),
    ]);
    membersCount = membersRes.count ?? 0;
    rolesCount = rolesRes.count ?? 0;
    unreadCount = unreadRes.count ?? 0;
    recent = (recentRes.data ?? []) as typeof recent;
    audit = ((auditRes.data ?? []) as typeof audit).filter(Boolean);
  }

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="cc-hero">
            <div>
              <p className="eyebrow">Staff</p>
              <h1 className="page-title">Control <span className="text-accent">Center</span></h1>
              <p className="page-lead">Manage roles, members, and staff operations for Phoenix RP.</p>
            </div>
            {session && isStaff ? <span className="cc-pill"><span className="cc-pill-dot" /> Staff access</span> : null}
          </section>

          {!session ? (
            <section className="card cc-panel">
              <p className="section-kicker">Sign in</p>
              <h2 className="card-title" style={{ marginTop: 8 }}>Sign in required</h2>
              <p className="panel-muted">Log in with Discord to access the staff panel.</p>
              <div style={{ marginTop: 18 }}><a className="btn btn-primary" href="/api/auth/login">Login with Discord</a></div>
            </section>
          ) : !isStaff ? (
            <section className="card cc-panel">
              <p className="section-kicker">Access</p>
              <h2 className="card-title" style={{ marginTop: 8 }}>No access</h2>
              <p className="panel-muted">Your account ({session.username}) doesn&apos;t have staff panel access.</p>
              <div style={{ marginTop: 18 }}><Link className="btn btn-ghost" href="/profile">Go to profile</Link></div>
            </section>
          ) : (
            <>
              <section className="cc-stats">
                <div className="card cc-stat"><div className="cc-stat-label">Members</div><div className="cc-stat-value">{membersCount}</div></div>
                <div className="card cc-stat"><div className="cc-stat-label">Roles</div><div className="cc-stat-value">{rolesCount}</div></div>
                <div className="card cc-stat"><div className="cc-stat-label">Your unread</div><div className="cc-stat-value">{unreadCount}</div></div>
                <div className="card cc-stat">
                  <div className="cc-stat-label">Signed in as</div>
                  <div className="cc-stat-user">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={session.avatar} alt="" width={28} height={28} className="cc-stat-avatar" />
                    <span>{session.username}</span>
                  </div>
                </div>
              </section>

              <div className="cc-grid">
                <section className="card cc-panel">
                  <p className="section-kicker">Manage</p>
                  <h2 className="card-title" style={{ marginTop: 8 }}>Control modules</h2>
                  <div className="cc-module-grid">
                    <Link className="cc-module" href="/staff/roles">
                      <div className="cc-module-icon"><RoleIcon name="shield" size={18} /></div>
                      <div><div className="cc-module-title">Roles &amp; permissions</div><div className="panel-muted">View role icons, colors, and permissions.</div></div>
                    </Link>
                    <Link className="cc-module" href="/staff/members">
                      <div className="cc-module-icon"><RoleIcon name="user" size={18} /></div>
                      <div><div className="cc-module-title">Members</div><div className="panel-muted">See logged-in members and assigned roles.</div></div>
                    </Link>
                    <Link className="cc-module" href="/profile">
                      <div className="cc-module-icon"><RoleIcon name="bolt" size={18} /></div>
                      <div><div className="cc-module-title">Your profile</div><div className="panel-muted">Device push settings and account details.</div></div>
                    </Link>
                  </div>
                </section>

                <section className="card cc-panel">
                  <p className="section-kicker">Identity</p>
                  <h2 className="card-title" style={{ marginTop: 8 }}>Your roles</h2>
                  <div className="perm-chips" style={{ marginTop: 12 }}>
                    {(access?.roles ?? []).map((r) => (
                      <span className="perm-chip role-chip" key={r.id} style={{ borderColor: `color-mix(in srgb, ${r.color || '#8aa0b8'} 45%, transparent)`, color: "var(--ink)" }}>
                        <span className="role-chip-icon" style={{ color: r.color || "#8aa0b8" }}><RoleIcon name={r.icon || "user"} size={13} /></span>
                        {r.name}
                      </span>
                    ))}
                  </div>
                  <p className="panel-muted" style={{ marginTop: 14 }}>Owner account is locked and always has full access.</p>
                </section>
              </div>

              <div className="cc-grid">
                <section className="card cc-panel">
                  <p className="section-kicker">Activity</p>
                  <h2 className="card-title" style={{ marginTop: 8 }}>Recent members</h2>
                  {recent.length === 0 ? <p className="panel-muted">No members yet.</p> : (
                    <div className="cc-list">
                      {recent.map((m) => (
                        <div key={m.discord_id} className="cc-list-row">
                          <div className="cc-list-main">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={m.avatar || "/images/logo.webp"} alt="" width={36} height={36} className="cc-list-avatar" />
                            <div>
                              <div className="cc-list-title">{m.username}</div>
                              <div className="cc-list-sub">{m.discord_id}</div>
                            </div>
                          </div>
                          <div className="cc-list-meta">{m.last_login_at ? new Date(m.last_login_at).toLocaleString() : ""}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="card cc-panel">
                  <p className="section-kicker">Audit</p>
                  <h2 className="card-title" style={{ marginTop: 8 }}>Recent activity logs</h2>
                  {audit.length === 0 ? <p className="panel-muted">No logs yet. Actions will appear here after DB/log table is configured.</p> : (
                    <div className="cc-list">
                      {audit.map((l) => (
                        <div key={l.id} className="cc-list-row">
                          <div className="cc-list-main">
                            <div>
                              <div className="cc-list-title">{l.action}</div>
                              <div className="cc-list-sub">{l.username || "Unknown"}{typeof l.details?.message === 'string' ? ` · ${l.details.message}` : ""}</div>
                            </div>
                          </div>
                          <div className="cc-list-meta">{new Date(l.created_at).toLocaleString()}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
