import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PushSettings } from "@/components/PushSettings";
import Link from "next/link";

export default async function ProfilePage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="page-hero">
            <p className="eyebrow">Account</p>
            <h1 className="page-title">Your <span className="text-accent">profile</span></h1>
            <p className="page-lead">Manage your Phoenix RP account, roles, and device notifications.</p>
          </section>

          {!session ? (
            <div className="card panel-card">
              <h2 className="card-title">Not signed in</h2>
              <p className="panel-muted">Log in with Discord to view your profile.</p>
              <div style={{ marginTop: 16 }}><a className="btn btn-primary" href="/api/auth/login">Login with Discord</a></div>
            </div>
          ) : (
            <div className="panel-grid">
              <div className="card panel-card">
                <p className="panel-kicker">Discord account</p>
                <div className="panel-user">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={session.avatar} alt="" className="panel-user-avatar" />
                  <div>
                    <div className="panel-user-name">{session.username}</div>
                    <div className="panel-muted">ID: {session.userId}</div>
                  </div>
                </div>
                <div style={{ marginTop: 16 }}>
                  <p className="panel-kicker">Roles</p>
                  <div className="perm-chips" style={{ marginTop: 8 }}>
                    {(access?.roles?.length ? access.roles : [{ name: "User", color: "#8aa0b8", id: "user" }]).map((r) => (
                      <span className="perm-chip" key={r.id} style={{ borderColor: `color-mix(in srgb, ${r.color || '#8aa0b8'} 40%, transparent)` }}>{r.name}</span>
                    ))}
                  </div>
                </div>
                <div style={{ marginTop: 18, display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {access?.isStaff ? <Link className="btn btn-ghost btn-small" href="/staff">Open Staff Panel</Link> : null}
                  <a className="btn btn-ghost btn-small" href="/api/auth/logout">Logout</a>
                </div>
              </div>

              <div className="card panel-card">
                <p className="panel-kicker">Notifications</p>
                <h2 className="card-title" style={{ marginBottom: 8 }}>Push notifications</h2>
                <p className="panel-muted" style={{ marginBottom: 14 }}>Enable browser/device notifications for Phoenix RP. Supported on modern browsers and installed PWAs.</p>
                <PushSettings vapidPublicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ""} />
              </div>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
