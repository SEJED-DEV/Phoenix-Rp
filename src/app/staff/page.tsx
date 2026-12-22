import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RoleIcon } from "@/components/RoleIcon";
import { PERMISSIONS } from "@/lib/staff/constants";
import { getDiscordGuildStats } from "@/lib/discord-stats";

export default async function StaffPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const isStaff = !!access?.permissions.includes(PERMISSIONS.PANEL_ACCESS);
  if (!session || !isStaff) notFound();
  const db = createAdminClient();

  let recent: { discord_id: string; username: string; avatar: string; last_login_at: string }[] = [];
  let audit: { id: string; action: string; username: string | null; created_at: string; details: Record<string, unknown> }[] = [];
  let logCount = 0;

  if (db) {
    const [recentRes, auditRes, countRes] = await Promise.all([
      db.from("profiles").select("discord_id,username,avatar,last_login_at").order("last_login_at", { ascending: false }).limit(5),
      db.from("audit_logs").select("id,action,username,created_at,details").order("created_at", { ascending: false }).limit(12),
      db.from("audit_logs").select("id", { count: "exact", head: true }),
    ]);
    recent = (recentRes.data ?? []) as typeof recent;
    audit = ((auditRes.data ?? []) as typeof audit).filter(Boolean);
    logCount = countRes.count ?? 0;
  }

  const discord = await getDiscordGuildStats();
  const owner = isOwner(session.userId);

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="cc-hero">
            <div>
              <p className="eyebrow">Staff</p>
              <h1 className="page-title">Control <span className="text-accent">Center</span></h1>
              <p className="page-lead">Manage roles, logs, and staff operations for Phoenix RP.</p>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <span className="cc-pill"><span className="cc-pill-dot" /> Staff access</span>
              {owner ? (
                <Link href="/staff/settings" className="cc-icon-btn" aria-label="Owner settings" title="Owner settings">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="18" height="18" aria-hidden="true">
                    <path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" />
                    <path d="M19.4 15a1 1 0 0 0 .2 1.8l.1.1a2 2 0 0 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.8.2 1 1 0 0 0-.2.6V21a2 2 0 0 1-4 0v-.1a1 1 0 0 0-1.8-.2 1 1 0 0 0-1.8-.2l-.1.1a2 2 0 0 1-2.8-2.8l.1-.1a1 1 0 0 0-.2-1.8 1 1 0 0 0-.6-.2H3a2 2 0 0 1 0-4h.1a1 1 0 0 0 .2-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.8-.2 1 1 0 0 0 .2-.6V3a2 2 0 0 1 4 0v.1a1 1 0 0 0 1.8.2 1 1 0 0 0 1.8.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0 .2 1.8 1 1 0 0 0 .6.2H21a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.5.2Z" />
                  </svg>
                </Link>
              ) : null}
            </div>
          </section>

          <section className="card cc-panel">
            <div className="cc-panel-head">
              <div>
                <p className="section-kicker">Discord</p>
                <h2 className="card-title" style={{ marginTop: 8 }}>Server overview</h2>
                <p className="panel-muted" style={{ marginTop: 6 }}>{discord.available ? `${discord.name} live stats` : "Discord stats unavailable. Add bot token and guild ID on the server."}</p>
              </div>
              <span className={`cc-status-pill ${discord.available ? "is-ok" : ""}`}>{discord.available ? "Connected" : "Unavailable"}</span>
            </div>
            <div className="cc-stats cc-stats-boxed">
              <div className="cc-stat cc-stat-box">
                <div className="cc-stat-label">Discord members</div>
                <div className="cc-stat-value">{discord.available ? discord.members.toLocaleString() : "-"}</div>
                <div className="cc-stat-note">{discord.name}</div>
              </div>
              <div className="cc-stat cc-stat-box">
                <div className="cc-stat-label">Online now</div>
                <div className="cc-stat-value">{discord.available ? discord.online.toLocaleString() : "-"}</div>
                <div className="cc-stat-note">Live presence</div>
              </div>
              <div className="cc-stat cc-stat-box">
                <div className="cc-stat-label">Discord roles</div>
                <div className="cc-stat-value">{discord.available ? discord.roles.toLocaleString() : "-"}</div>
                <div className="cc-stat-note">Server roles</div>
              </div>
              <div className="cc-stat cc-stat-box">
                <div className="cc-stat-label">Boosts</div>
                <div className="cc-stat-value">{discord.available ? discord.boosts.toLocaleString() : "-"}</div>
                <div className="cc-stat-note">Tier {discord.boostTier}</div>
              </div>
            </div>
          </section>

          <div className="cc-grid">
            <section className="card cc-panel">
              <p className="section-kicker">Manage</p>
              <h2 className="card-title" style={{ marginTop: 8 }}>Control modules</h2>
              <div className="cc-module-grid">
                <Link className="cc-module cc-stat-box" href="/staff/logs">
                  <div className="cc-module-icon"><RoleIcon name="bolt" size={18} /></div>
                  <div>
                    <div className="cc-module-title">Activity logs</div>
                    <div className="panel-muted">Search and filter every recorded action. {logCount ? `${logCount.toLocaleString()} total.` : "No logs yet."}</div>
                  </div>
                </Link>
                {access?.permissions.includes(PERMISSIONS.APPLICATIONS_MANAGE) ? (
                  <Link className="cc-module cc-stat-box" href="/staff/applications">
                    <div className="cc-module-icon"><RoleIcon name="star" size={18} /></div>
                    <div>
                      <div className="cc-module-title">Application Center</div>
                      <div className="panel-muted">Edit applications, check answers, and review scores.</div>
                    </div>
                  </Link>
                ) : null}
                <div className="cc-module cc-module-static cc-stat-box">
                  <div className="cc-module-icon"><RoleIcon name="shield" size={18} /></div>
                  <div>
                    <div className="cc-module-title">Discord status</div>
                    <div className="panel-muted">{discord.available ? `${discord.name} is connected.` : "Discord stats unavailable. Add bot token and guild ID on the server."}</div>
                  </div>
                </div>
              </div>
            </section>

            <section className="card cc-panel">
              <p className="section-kicker">Identity</p>
              <h2 className="card-title" style={{ marginTop: 8 }}>Your roles</h2>
              <div className="perm-chips cc-stat-box" style={{ marginTop: 12, padding: 14 }}>
                {(access?.roles ?? []).map((r) => (
                  <span className="perm-chip role-chip" key={r.id} style={{ borderColor: `color-mix(in srgb, ${r.color || '#8aa0b8'} 45%, transparent)`, color: "var(--ink)" }}>
                    <span className="role-chip-icon" style={{ color: r.color || "#8aa0b8" }}><RoleIcon name={r.icon || "user"} size={13} /></span>
                    {r.name}
                  </span>
                ))}
              </div>
              <p className="panel-muted" style={{ marginTop: 14 }}>Signed in as {session.username}. Owner account is locked and always has full access.</p>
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
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                <div>
                  <p className="section-kicker">Audit</p>
                  <h2 className="card-title" style={{ marginTop: 8 }}>Recent activity logs</h2>
                </div>
                <Link className="btn btn-ghost btn-small" href="/staff/logs">Open logs</Link>
              </div>
              {audit.length === 0 ? <p className="panel-muted" style={{ marginTop: 10 }}>No logs yet.</p> : (
                <div className="cc-list">
                  {audit.map((l) => (
                    <div key={l.id} className="cc-list-row">
                      <div className="cc-list-main">
                        <div>
                          <div className="cc-list-title">{l.action}</div>
                          <div className="cc-list-sub">{l.username || "Unknown"}{typeof l.details?.message === "string" ? ` · ${l.details.message}` : ""}</div>
                        </div>
                      </div>
                      <div className="cc-list-meta">{new Date(l.created_at).toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
