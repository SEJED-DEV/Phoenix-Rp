import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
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

  if (db && session && isStaff) {
    const [membersRes, rolesRes, unreadRes, recentRes] = await Promise.all([
      db.from("profiles").select("discord_id", { count: "exact", head: true }),
      db.from("staff_roles").select("id", { count: "exact", head: true }),
      db.from("notifications").select("id", { count: "exact", head: true }).eq("discord_id", session.userId).is("read_at", null),
      db.from("profiles").select("discord_id,username,avatar,last_login_at").order("last_login_at", { ascending: false }).limit(5),
    ]);
    membersCount = membersRes.count ?? 0;
    rolesCount = rolesRes.count ?? 0;
    unreadCount = unreadRes.count ?? 0;
    recent = (recentRes.data ?? []) as typeof recent;
  }

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="page-hero">
            <p className="eyebrow">Staff</p>
            <h1 className="page-title">Control <span className="text-accent">Center</span></h1>
            <p className="page-lead">Manage the community site, roles, members, and notifications from one place.</p>
          </section>

          {!session ? (
            <div className="card panel-card">
              <h2 className="card-title">Sign in required</h2>
              <p className="panel-muted">Log in with Discord to access the staff panel.</p>
              <div style={{ marginTop: 16 }}><a className="btn btn-primary" href="/api/auth/login">Login with Discord</a></div>
            </div>
          ) : !isStaff ? (
            <div className="card panel-card">
              <h2 className="card-title">No access</h2>
              <p className="panel-muted">Your account ({session.username}) doesn&apos;t have staff panel access.</p>
              <div style={{ marginTop: 16 }}><Link className="btn btn-ghost" href="/profile">Go to profile</Link></div>
            </div>
          ) : (
            <>
              <section className="panel-grid">
                <div className="card panel-card">
                  <p className="panel-kicker">Signed in</p>
                  <div className="panel-user">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={session.avatar} alt="" className="panel-user-avatar" />
                    <div>
                      <div className="panel-user-name">{session.username}</div>
                      <div className="panel-muted">{access?.roles.map(r => r.name).join(", ") || "No roles"}</div>
                    </div>
                  </div>
                </div>
                <div className="card panel-card">
                  <p className="panel-kicker">Overview</p>
                  <div className="panel-stats">
                    <div className="panel-stat"><span className="panel-stat-value">{membersCount}</span><span className="panel-stat-label">Members</span></div>
                    <div className="panel-stat"><span className="panel-stat-value">{rolesCount}</span><span className="panel-stat-label">Roles</span></div>
                    <div className="panel-stat"><span className="panel-stat-value">{unreadCount}</span><span className="panel-stat-label">Unread</span></div>
                  </div>
                </div>
              </section>

              <section className="panel-grid panel-grid-links">
                <Link className="card panel-card panel-link-card" href="/staff/roles">
                  <p className="panel-kicker">Access</p>
                  <h2 className="card-title">Roles & permissions</h2>
                  <p className="panel-muted">Create roles and control what staff can manage.</p>
                </Link>
                <Link className="card panel-card panel-link-card" href="/staff/members">
                  <p className="panel-kicker">People</p>
                  <h2 className="card-title">Members</h2>
                  <p className="panel-muted">View logged-in members and assign roles.</p>
                </Link>
                <Link className="card panel-card panel-link-card" href="/profile">
                  <p className="panel-kicker">You</p>
                  <h2 className="card-title">Your profile</h2>
                  <p className="panel-muted">Notification and device push settings.</p>
                </Link>
              </section>

              <section className="card panel-card">
                <p className="panel-kicker">Recent logins</p>
                <h2 className="card-title" style={{ marginBottom: 12 }}>Recent members</h2>
                <div className="panel-list">
                  {recent.length === 0 ? <p className="panel-muted">No members yet.</p> : recent.map((m) => (
                    <div className="panel-list-row" key={m.discord_id}>
                      <div className="panel-list-main">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.avatar || "/images/logo.webp"} alt="" className="panel-list-avatar" />
                        <div>
                          <div className="panel-list-title">{m.username}</div>
                          <div className="panel-muted">{m.discord_id}</div>
                        </div>
                      </div>
                      <div className="panel-muted">{m.last_login_at ? new Date(m.last_login_at).toLocaleString() : ""}</div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
