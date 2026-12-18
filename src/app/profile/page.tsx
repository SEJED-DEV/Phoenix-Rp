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
      <main className="doc-page">
        <div className="container doc-narrow">
          <div className="doc-hero">
            <p className="section-kicker">Account</p>
            <h1 className="doc-title">Profile</h1>
            <p className="doc-lead">Manage your Discord account, roles, and device notifications.</p>
          </div>

          {!session ? (
            <div className="docs-body">
              <section className="docs-section">
                <p className="docs-section-kicker">Sign in</p>
                <h2 className="docs-heading">Not signed in</h2>
                <p className="docs-text">Log in with Discord to view your profile.</p>
                <div style={{ marginTop: 18 }}>
                  <a className="btn btn-primary" href="/api/auth/login">Login with Discord</a>
                </div>
              </section>
            </div>
          ) : (
            <div className="docs-body">
              <section className="docs-section">
                <p className="docs-section-kicker">Discord account</p>
                <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 18 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={session.avatar} alt="" width={64} height={64} style={{ width: 64, height: 64, borderRadius: 16, objectFit: "cover", border: "1px solid var(--line)" }} />
                  <div>
                    <h2 className="docs-heading" style={{ marginBottom: 4 }}>{session.username}</h2>
                    <p className="docs-text" style={{ margin: 0 }}>ID: <code className="docs-code">{session.userId}</code></p>
                  </div>
                </div>
                <p className="docs-text" style={{ marginBottom: 10 }}><strong>Roles</strong></p>
                <div className="perm-chips" style={{ marginTop: 0 }}>
                  {(access?.roles?.length ? access.roles : [{ name: "User", color: "#8aa0b8", id: "user" }]).map((r) => (
                    <span className="perm-chip" key={r.id} style={{ borderColor: `color-mix(in srgb, ${r.color || '#8aa0b8'} 40%, transparent)` }}>{r.name}</span>
                  ))}
                </div>
                <div style={{ marginTop: 20, display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {access?.isStaff ? <Link className="btn btn-ghost btn-small" href="/staff">Open Staff Panel</Link> : null}
                  <a className="btn btn-ghost btn-small" href="/api/auth/logout">Logout</a>
                </div>
              </section>

              <section className="docs-section">
                <p className="docs-section-kicker">Notifications</p>
                <h2 className="docs-heading">Push notifications</h2>
                <p className="docs-text">Enable browser/device notifications for Phoenix RP. Works on supported browsers and installed PWAs.</p>
                <div style={{ marginTop: 16 }}>
                  <PushSettings vapidPublicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ""} />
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
