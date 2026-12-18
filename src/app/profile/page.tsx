import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PushSettings } from "@/components/PushSettings";
import { RoleIcon } from "@/components/RoleIcon";
import Link from "next/link";

export default async function ProfilePage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="cc-hero">
            <div>
              <p className="eyebrow">Account</p>
              <h1 className="page-title">Your <span className="text-accent">profile</span></h1>
              <p className="page-lead">Manage your Discord identity, roles, and device notifications.</p>
            </div>
            {session ? (
              <div className="cc-hero-meta">
                <span className="cc-pill"><span className="cc-pill-dot" /> Signed in</span>
              </div>
            ) : null}
          </section>

          {!session ? (
            <section className="card cc-panel">
              <p className="section-kicker">Sign in</p>
              <h2 className="card-title" style={{ marginTop: 8 }}>Not signed in</h2>
              <p className="panel-muted">Log in with Discord to view your profile and manage notifications.</p>
              <div style={{ marginTop: 18 }}><a className="btn btn-primary" href="/api/auth/login">Login with Discord</a></div>
            </section>
          ) : (
            <div className="cc-grid">
              <section className="card cc-panel cc-panel-main">
                <div className="cc-profile">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={session.avatar} alt="" width={72} height={72} className="cc-avatar" />
                  <div className="cc-profile-body">
                    <p className="section-kicker">Discord account</p>
                    <h2 className="cc-name">{session.username}</h2>
                    <p className="panel-muted cc-id">ID: <code className="docs-code">{session.userId}</code></p>
                    <div className="perm-chips" style={{ marginTop: 12 }}>
                      {(access?.roles?.length ? access.roles : [{ name: "User", color: "#8aa0b8", icon: "user", id: "user" }]).map((r) => (
                        <span className="perm-chip role-chip" key={r.id} style={{ borderColor: `color-mix(in srgb, ${r.color || '#8aa0b8'} 45%, transparent)`, color: "var(--ink)" }}>
                          <span className="role-chip-icon" style={{ color: r.color || "#8aa0b8" }}><RoleIcon name={r.icon || "user"} size={13} /></span>
                          {r.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="cc-actions">
                  {access?.isStaff ? <Link className="btn btn-ghost btn-small" href="/staff">Open Control Center</Link> : null}
                  <a className="btn btn-ghost btn-small" href="/api/auth/logout">Logout</a>
                </div>
              </section>

              <section className="card cc-panel">
                <p className="section-kicker">Device</p>
                <h2 className="card-title" style={{ marginTop: 8 }}>Push notifications</h2>
                <p className="panel-muted">Enable browser/device notifications for Phoenix RP. Works on supported browsers and installed PWAs.</p>
                <div style={{ marginTop: 16 }}>
                  <PushSettings vapidPublicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ""} />
                </div>
              </section>

              <section className="card cc-panel">
                <p className="section-kicker">Quick links</p>
                <h2 className="card-title" style={{ marginTop: 8 }}>Account actions</h2>
                <div className="cc-link-list">
                  <Link className="cc-link-row" href="/docs"><span>Docs</span><span className="cc-link-arrow">→</span></Link>
                  <Link className="cc-link-row" href="/changelog"><span>Changelog</span><span className="cc-link-arrow">→</span></Link>
                  {access?.isStaff ? <Link className="cc-link-row" href="/staff"><span>Staff Control Center</span><span className="cc-link-arrow">→</span></Link> : null}
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
