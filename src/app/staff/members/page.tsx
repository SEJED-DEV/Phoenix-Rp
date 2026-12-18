import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS, LOCKED_OWNER_DISCORD_ID } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import Link from "next/link";

type MemberRow = { discord_id: string; username: string; avatar: string; last_login_at: string; staff_user_roles: { staff_roles: { name: string; color: string; locked: boolean } | null }[] };

export default async function StaffMembersPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const can = !!access?.permissions.includes(PERMISSIONS.MEMBERS_MANAGE);
  const db = createAdminClient();
  const { data: members } = (can && db)
    ? await db.from("profiles").select("discord_id,username,avatar,last_login_at,staff_user_roles(staff_roles(name,color,locked))").order("last_login_at", { ascending: false }).limit(100)
    : { data: [] as MemberRow[] };

  return (
    <>
      <SiteHeader />
      <main className="doc-page">
        <div className="container doc-narrow">
          <div className="doc-hero">
            <p className="section-kicker"><Link href="/staff" style={{ color: "inherit", textDecoration: "none" }}>Staff</Link></p>
            <h1 className="doc-title">Members</h1>
            <p className="doc-lead">Members appear here after they log in with Discord. Owner account is locked.</p>
          </div>
          {!session || !can ? (
            <div className="docs-body"><section className="docs-section"><p className="docs-text">You don&apos;t have access to manage members.</p></section></div>
          ) : (
            <div className="docs-body">
              <section className="docs-section">
                <p className="docs-section-kicker">Community</p>
                <h2 className="docs-heading">Logged-in members</h2>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {((members ?? []) as MemberRow[]).map((m) => {
                    const roles = (m.staff_user_roles ?? []).map((x) => x.staff_roles).filter((r): r is { name: string; color: string; locked: boolean } => !!r);
                    const locked = m.discord_id === LOCKED_OWNER_DISCORD_ID;
                    return (
                      <div key={m.discord_id} style={{ display: "flex", justifyContent: "space-between", gap: 16, padding: "14px 0", borderBottom: "1px solid var(--line)", alignItems: "flex-start", flexWrap: "wrap" }}>
                        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={m.avatar || "/images/logo.webp"} alt="" width={40} height={40} style={{ width: 40, height: 40, borderRadius: 12, objectFit: "cover", border: "1px solid var(--line)" }} />
                          <div>
                            <div style={{ color: "var(--ink)", fontWeight: 600, fontSize: 14, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                              {m.username}
                              {locked ? <span className="perm-chip">Locked Owner</span> : null}
                            </div>
                            <div className="docs-text" style={{ margin: "4px 0 0", fontSize: 12 }}>{m.discord_id}</div>
                            <div className="perm-chips" style={{ marginTop: 8 }}>
                              {roles.map((r) => <span className="perm-chip" key={r.name} style={{ borderColor: `color-mix(in srgb, ${r.color} 40%, transparent)` }}>{r.name}</span>)}
                            </div>
                          </div>
                        </div>
                        <div className="docs-text" style={{ margin: 0, fontSize: 12 }}>{m.last_login_at ? new Date(m.last_login_at).toLocaleString() : ""}</div>
                      </div>
                    );
                  })}
                  {(members ?? []).length === 0 ? <p className="docs-text">No members have logged in yet.</p> : null}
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
