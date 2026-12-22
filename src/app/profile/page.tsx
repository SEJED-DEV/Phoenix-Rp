import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PushSettings } from "@/components/PushSettings";
import { RoleIcon } from "@/components/RoleIcon";

export default async function ProfilePage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const roles = access?.roles?.length
    ? access.roles
    : [{ id: "user", name: "Community member", color: "#8aa0b8", icon: "user" }];

  return (
    <main className="profile-v2 page-main">
      <div className="container profile-v2-shell">
        <header className="profile-v2-heading">
          <div>
            <p className="profile-v2-eyebrow">PHOENIX RP · YOUR SPACE</p>
            <h1>Account <span>overview</span></h1>
            <p>Manage your identity, devices, and community shortcuts in one place.</p>
          </div>
          <span className={session ? "profile-v2-status is-online" : "profile-v2-status"}>
            <i /> {session ? "ACCOUNT CONNECTED" : "GUEST VIEW"}
          </span>
        </header>

        {!session ? (
          <section className="profile-v2-login">
            <div className="profile-v2-login-icon">↗</div>
            <div><p className="profile-v2-eyebrow">DISCORD ACCOUNT</p><h2>Your profile starts here.</h2><p>Sign in with Discord to view your roles and manage device notifications.</p></div>
            <a className="btn btn-primary" href="/api/auth/login">Continue with Discord</a>
          </section>
        ) : (
          <>
            <section className="profile-v2-identity">
              <div className="profile-v2-identity-glow" aria-hidden="true" />
              <div className="profile-v2-avatar-wrap">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={session.avatar || "/images/logo.webp"} alt="" className="profile-v2-avatar" />
                <span className="profile-v2-avatar-presence" />
              </div>
              <div className="profile-v2-identity-main">
                <span className="profile-v2-label">SIGNED IN WITH DISCORD</span>
                <h2>{session.username}</h2>
                <p>Your Phoenix RP community account</p>
                <div className="profile-v2-roles">
                  {roles.map((role) => (
                    <span className="profile-v2-role" key={role.id} style={{ "--role-color": role.color || "#8aa0b8" } as React.CSSProperties}>
                      <RoleIcon name={role.icon || "user"} size={14} /> {role.name}
                    </span>
                  ))}
                </div>
              </div>
              <div className="profile-v2-identity-actions">
                {access?.isStaff ? <Link href="/staff" className="profile-v2-action-link">Staff workspace <span>↗</span></Link> : null}
                <a href="/api/auth/logout" className="profile-v2-logout">Sign out <span>↗</span></a>
              </div>
            </section>

            <div className="profile-v2-grid">
              <section className="profile-v2-card profile-v2-notifications">
                <div className="profile-v2-card-head">
                  <div><span className="profile-v2-card-index">01 / DEVICES</span><h2>Notification settings</h2></div>
                  <span className="profile-v2-card-symbol">⌁</span>
                </div>
                <p className="profile-v2-card-description">Choose whether this browser or installed app can notify you when something important happens in the city.</p>
                <PushSettings vapidPublicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ""} />
              </section>

              <section className="profile-v2-card">
                <div className="profile-v2-card-head">
                  <div><span className="profile-v2-card-index">02 / COMMUNITY</span><h2>Useful places</h2></div>
                  <span className="profile-v2-card-symbol">⌘</span>
                </div>
                <div className="profile-v2-links">
                  <Link href="/changelog"><span className="profile-v2-link-icon">✳</span><span><strong>What's new</strong><small>See the latest Phoenix RP updates</small></span><b>↗</b></Link>
                  <Link href="/docs"><span className="profile-v2-link-icon">▤</span><span><strong>Community guide</strong><small>Learn how everything works</small></span><b>↗</b></Link>
                  <Link href="/"><span className="profile-v2-link-icon">⌂</span><span><strong>Return to the city</strong><small>Back to the main website</small></span><b>↗</b></Link>
                </div>
              </section>

              <section className="profile-v2-card profile-v2-access">
                <div className="profile-v2-card-head">
                  <div><span className="profile-v2-card-index">03 / ACCESS</span><h2>Your community access</h2></div>
                  <span className="profile-v2-card-symbol">⬡</span>
                </div>
                <p className="profile-v2-card-description">Your available features are based on the roles assigned to your Discord account.</p>
                <div className="profile-v2-access-list">
                  {roles.map((role) => (
                    <div className="profile-v2-access-row" key={role.id} style={{ "--role-color": role.color || "#8aa0b8" } as React.CSSProperties}>
                      <span><RoleIcon name={role.icon || "user"} size={15} /></span><strong>{role.name}</strong><small>Assigned role</small>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
