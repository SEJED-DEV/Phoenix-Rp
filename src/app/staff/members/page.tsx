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
      <main className="page-main">
        <div className="container section-stack">
          <section className="page-hero">
            <p className="eyebrow"><Link href="/staff" className="link-muted">Staff</Link> / Members</p>
            <h1 className="page-title">Community <span className="text-accent">members</span></h1>
            <p className="page-lead">Members appear here after they log in with Discord. Owner account is locked.</p>
          </section>
          {!session || !can ? (
            <div className="card panel-card"><p className="panel-muted">You don&apos;t have access to manage members.</p></div>
          ) : (
            <div className="card panel-card">
              <div className="panel-list">
                {((members ?? []) as MemberRow[]).map((m) => {
                  const roles = (m.staff_user_roles ?? []).map((x) => x.staff_roles).filter((r): r is { name: string; color: string; locked: boolean } => !!r);
                  const locked = m.discord_id === LOCKED_OWNER_DISCORD_ID;
                  return (
                    <div className="panel-list-row" key={m.discord_id}>
                      <div className="panel-list-main">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.avatar || "/images/logo.webp"} alt="" className="panel-list-avatar" />
                        <div>
                          <div className="panel-list-title">{m.username} {locked ? <span className="panel-badge">Locked Owner</span> : null}</div>
                          <div className="panel-muted">{m.discord_id}</div>
                          <div className="perm-chips" style={{ marginTop: 8 }}>
                            {roles.map((r) => <span className="perm-chip" key={r.name} style={{ borderColor: `color-mix(in srgb, ${r.color} 40%, transparent)` }}>{r.name}</span>)}
                          </div>
                        </div>
                      </div>
                      <div className="panel-muted">{m.last_login_at ? new Date(m.last_login_at).toLocaleString() : ""}</div>
                    </div>
                  );
                })}
                {(members ?? []).length === 0 ? <p className="panel-muted">No members have logged in yet.</p> : null}
              </div>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
