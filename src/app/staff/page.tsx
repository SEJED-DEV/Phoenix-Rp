import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { RoleIcon } from "@/components/RoleIcon";
import { PERMISSIONS } from "@/lib/staff/constants";
import { getDiscordGuildStats } from "@/lib/discord-stats";

function StatCard({ label, value, note, icon }: { label: string; value: string; note: string; icon: string }) {
  return (
    <article className="ops-overview-stat">
      <div className="ops-overview-stat-top"><span>{label}</span><span className="ops-overview-stat-icon" aria-hidden="true">{icon}</span></div>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

export default async function StaffPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const isStaff = !!access?.permissions.includes(PERMISSIONS.PANEL_ACCESS);
  if (!session || !access || !isStaff) notFound();

  const db = createAdminClient();
  let recent: { discord_id: string; username: string; avatar: string; last_login_at: string }[] = [];
  if (db) {
    const recentRes = await db
      .from("profiles")
      .select("discord_id,username,avatar,last_login_at")
      .order("last_login_at", { ascending: false })
      .limit(6);
    recent = (recentRes.data ?? []) as typeof recent;
  }

  const discord = await getDiscordGuildStats();
  const owner = isOwner(session.userId);
  const permissions = access.permissions;
  const canApplications = permissions.some((permission) => [
    PERMISSIONS.APPLICATIONS_MANAGE,
    PERMISSIONS.APPLICATIONS_VIEW,
    PERMISSIONS.APPLICATIONS_REVIEW,
    PERMISSIONS.APPLICATIONS_QUESTIONS,
    PERMISSIONS.APPLICATIONS_ELIGIBILITY,
    PERMISSIONS.APPLICATIONS_FORMS,
  ].includes(permission as typeof PERMISSIONS.APPLICATIONS_MANAGE));

  let pendingApplicationCount = 0;\n  let onHoldApplicationCount = 0;
  if (canApplications && db) {
    const [pendingResult, holdResult] = await Promise.all([
      db.from("application_submissions").select("id", { count: "exact", head: true }).eq("status", "pending"),
      db.from("application_submissions").select("id", { count: "exact", head: true }).eq("status", "on_hold"),
    ]);
    pendingApplicationCount = pendingResult.count ?? 0;
    onHoldApplicationCount = holdResult.count ?? 0;
  }

  const actions = [
    { href: "/staff/logs", label: "Activity logs", description: "Search, filter, and export recorded staff activity.", icon: "↗", visible: true, tag: "MONITORING" },
    { href: "/staff/applications", label: "Application center", description: pendingApplicationCount + onHoldApplicationCount > 0 ? `${pendingApplicationCount} pending · ${onHoldApplicationCount} on hold. Open the submissions queue to respond.` : "Manage forms, eligibility rules, and submitted applications.", icon: "▤", visible: canApplications, tag: "COMMUNITY" },
    { href: "/staff/members", label: "Manage members", description: "View member accounts and manage eligible staff-role assignments.", icon: "♙", visible: permissions.some((permission) => [PERMISSIONS.MEMBERS_MANAGE, PERMISSIONS.MEMBERS_VIEW, PERMISSIONS.MEMBERS_ROLES_ASSIGN, PERMISSIONS.MEMBERS_ROLES_REMOVE].includes(permission as typeof PERMISSIONS.MEMBERS_MANAGE)), tag: "COMMUNITY" },
    { href: "/staff/settings/roles", label: "Roles & access", description: "Control staff roles and the permissions attached to them.", icon: "⬡", visible: permissions.includes(PERMISSIONS.ROLES_MANAGE), tag: "ACCESS" },
    { href: "/staff/settings", label: "Site configuration", description: "Customize public pages, navigation, and community settings.", icon: "⚙", visible: owner || permissions.includes(PERMISSIONS.SETTINGS_MANAGE), tag: "CONFIGURATION" },
    { href: "/staff/updates", label: "Deployment center", description: "Review releases and deploy approved changes to production.", icon: "⟳", visible: owner && permissions.includes(PERMISSIONS.UPDATES_MANAGE), tag: "OWNER ONLY" },
  ].filter((item) => item.visible);

  return (
    <main className="staff-page ops-overview">
      <div className="ops-overview-shell">
        <header className="ops-overview-hero">
          <div>
            <p className="ops-overview-eyebrow">PHOENIX RP / OPERATIONS</p>
            <h1>Good to see you, <span>{session.username}</span>.</h1>
            <p>Your operations workspace is ready. Here is the current state of the community and your available tools.</p>
          </div>
          <div className="ops-overview-hero-side">
            <span className="ops-overview-live"><i /> LIVE WORKSPACE</span>
            <span className="ops-overview-role">{owner ? "OWNER ACCESS" : "STAFF ACCESS"}</span>
          </div>
          <div className="ops-overview-hero-orbit" aria-hidden="true"><span /><span /><span /></div>
        </header>

        <section className="ops-overview-section">
          <div className="ops-overview-section-heading">
            <div><span>01 / COMMUNITY PULSE</span><h2>Server overview</h2></div>
            <p>{discord.available ? `Connected to ${discord.name}` : "Live Discord data is currently unavailable"}</p>
          </div>
          <div className="ops-overview-metrics">
            <StatCard label="Discord members" value={discord.available ? discord.members.toLocaleString() : "—"} note="Total community members" icon="◎" />
            <StatCard label="Online now" value={discord.available ? discord.online.toLocaleString() : "—"} note="Members currently online" icon="◉" />
            <StatCard label="Server roles" value={discord.available ? discord.roles.toLocaleString() : "—"} note="Configured Discord roles" icon="⬡" />
            <StatCard label="Server boosts" value={discord.available ? discord.boosts.toLocaleString() : "—"} note={discord.available ? `Boost tier ${discord.boostTier}` : "Discord connection required"} icon="✦" />
          </div>
        </section>

        {canApplications ? <section className="ops-overview-section ops-overview-application-alert"><div className="ops-overview-section-heading"><div><span>APPLICATION ACTIVITY</span><h2>Submission overview</h2></div><p>{pendingApplicationCount > 0 ? "Staff action required" : "No pending submissions"}</p></div><div className="ops-overview-card"><strong>{pendingApplicationCount + onHoldApplicationCount}</strong><span>active application(s)</span><p>{pendingApplicationCount} pending review · {onHoldApplicationCount} on hold. New submissions are sent to the staff notification inbox.</p><Link href="/staff/applications">Open application center ↗</Link></div></section> : null}

        <div className="ops-overview-columns">
          <section className="ops-overview-card ops-overview-tools">
            <div className="ops-overview-section-heading">
              <div><span>02 / YOUR WORKSPACE</span><h2>Quick access</h2></div>
              <small>{actions.length} available tools</small>
            </div>
            <div className="ops-overview-action-list">
              {actions.map((item) => (
                <Link href={item.href} key={item.href} className="ops-overview-action">
                  <span className="ops-overview-action-icon" aria-hidden="true">{item.icon}</span>
                  <span className="ops-overview-action-copy"><small>{item.tag}</small><strong>{item.label}</strong><span>{item.description}</span></span>
                  <span className="ops-overview-action-arrow" aria-hidden="true">↗</span>
                </Link>
              ))}
              {actions.length === 0 ? <p className="ops-overview-empty">No management tools are assigned to this account yet.</p> : null}
            </div>
          </section>

          <div className="ops-overview-side">
            <section className="ops-overview-card">
              <div className="ops-overview-section-heading">
                <div><span>03 / COMMUNITY</span><h2>Recently active</h2></div>
                <small>Last sign-ins</small>
              </div>
              {recent.length ? (
                <div className="ops-overview-members">
                  {recent.map((member) => (
                    <div className="ops-overview-member" key={member.discord_id}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={member.avatar || "/images/logo.webp"} alt="" width={38} height={38} />
                      <div><strong>{member.username}</strong><span>{member.last_login_at ? new Date(member.last_login_at).toLocaleString() : "No sign-in recorded"}</span></div>
                    </div>
                  ))}
                </div>
              ) : <p className="ops-overview-empty">Member activity will appear here after the first sign-ins.</p>}
            </section>

            <section className="ops-overview-card ops-overview-access">
              <div className="ops-overview-section-heading"><div><span>04 / ACCOUNT</span><h2>Your access</h2></div></div>
              <div className="ops-overview-role-list">
                {(access.roles ?? []).map((role) => (
                  <span className="ops-overview-role-chip" key={role.id} style={{ borderColor: `color-mix(in srgb, ${role.color || "#8aa0b8"} 45%, transparent)` }}>
                    <span style={{ color: role.color || "#8aa0b8" }}><RoleIcon name={role.icon || "user"} size={13} /></span>{role.name}
                  </span>
                ))}
                {(access.roles ?? []).length === 0 ? <span className="ops-overview-empty">No assigned roles.</span> : null}
              </div>
              <p>Signed in as <strong>{session.username}</strong>. Your available tools are determined by the permissions assigned to your roles.</p>
              {owner ? <span className="ops-overview-owner-note">Owner account · full access enabled</span> : null}
            </section>
          </div>
        </div>

        <footer className="ops-overview-foot"><span>PHOENIX RP OPERATIONS</span><span>ACCESS IS LOGGED · USE RESPONSIBLY</span></footer>
      </div>
    </main>
  );
}
