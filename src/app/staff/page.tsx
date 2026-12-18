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
      <main className="doc-page">
        <div className="container doc-narrow">
          <div className="doc-hero">
            <p className="section-kicker">Staff</p>
            <h1 className="doc-title">Control Center</h1>
            <p className="doc-lead">Manage roles, members, and staff tools for Phoenix RP.</p>
          </div>

          {!session ? (
            <div className="docs-body">
              <section className="docs-section">
                <p className="docs-section-kicker">Sign in</p>
                <h2 className="docs-heading">Sign in required</h2>
                <p className="docs-text">Log in with Discord to access the staff panel.</p>
                <div style={{ marginTop: 18 }}><a className="btn btn-primary" href="/api/auth/login">Login with Discord</a></div>
              </section>
            </div>
          ) : !isStaff ? (
            <div className="docs-body">
              <section className="docs-section">
                <p className="docs-section-kicker">Access</p>
                <h2 className="docs-heading">No access</h2>
                <p className="docs-text">Your account ({session.username}) doesn&apos;t have staff panel access.</p>
                <div style={{ marginTop: 18 }}><Link className="btn btn-ghost" href="/profile">Go to profile</Link></div>
              </section>
            </div>
          ) : (
            <div className="docs-body">
              <section className="docs-section">
                <p className="docs-section-kicker">Signed in</p>
                <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={session.avatar} alt="" width={52} height={52} style={{ width: 52, height: 52, borderRadius: 14, objectFit: "cover", border: "1px solid var(--line)" }} />
                    <div>
                      <h2 className="docs-heading" style={{ marginBottom: 4 }}>{session.username}</h2>
                      <p className="docs-text" style={{ margin: 0 }}>{access?.roles.map(r => r.name).join(", ") || "No roles"}</p>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
                    <div><div style={{ fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{membersCount}</div><div className="docs-text" style={{ margin: 0 }}>Members</div></div>
                    <div><div style={{ fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{rolesCount}</div><div className="docs-text" style={{ margin: 0 }}>Roles</div></div>
                    <div><div style={{ fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{unreadCount}</div><div className="docs-text" style={{ margin: 0 }}>Unread</div></div>
                  </div>
                </div>
              </section>

              <section className="docs-section">
                <p className="docs-section-kicker">Manage</p>
                <h2 className="docs-heading">Staff tools</h2>
                <div className="docs-cards">
                  <Link className="docs-card" href="/staff/roles" style={{ textDecoration: "none", color: "inherit" }}>
                    <h3 className="docs-card-title">Roles &amp; permissions</h3>
                    <p className="docs-card-text">View roles and permission assignments.</p>
                  </Link>
                  <Link className="docs-card" href="/staff/members" style={{ textDecoration: "none", color: "inherit" }}>
                    <h3 className="docs-card-title">Members</h3>
                    <p className="docs-card-text">View members who logged in and their roles.</p>
                  </Link>
                  <Link className="docs-card" href="/profile" style={{ textDecoration: "none", color: "inherit" }}>
                    <h3 className="docs-card-title">Your profile</h3>
                    <p className="docs-card-text">Notification and device push settings.</p>
                  </Link>
                </div>
              </section>

              <section className="docs-section">
                <p className="docs-section-kicker">Activity</p>
                <h2 className="docs-heading">Recent members</h2>
                {recent.length === 0 ? <p className="docs-text">No members yet.</p> : (
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    {recent.map((m) => (
                      <div key={m.discord_id} style={{ display: "flex", justifyContent: "space-between", gap: 16, padding: "12px 0", borderBottom: "1px solid var(--line)", alignItems: "center", flexWrap: "wrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={m.avatar || "/images/logo.webp"} alt="" width={36} height={36} style={{ width: 36, height: 36, borderRadius: 10, objectFit: "cover", border: "1px solid var(--line)" }} />
                          <div>
                            <div style={{ color: "var(--ink)", fontWeight: 600, fontSize: 14 }}>{m.username}</div>
                            <div className="docs-text" style={{ margin: 0, fontSize: 12 }}>{m.discord_id}</div>
                          </div>
                        </div>
                        <div className="docs-text" style={{ margin: 0, fontSize: 12 }}>{m.last_login_at ? new Date(m.last_login_at).toLocaleString() : ""}</div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
