"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type PhoenixRole = { id: string; name: string; color: string; icon: string | null };
type RoleOption = { id: string; name: string; color: string; permissions: string[] };
type Member = {
  discordId: string; username: string; handle: string; avatar: string;
  isInGuild: boolean; firstSeenAt: string; lastSeenAt: string; lastRoleSyncAt: string;
  roles: PhoenixRole[]; isStaff: boolean; isProtected: boolean;
};
type Capabilities = {
  view: boolean; assign: boolean; remove: boolean; manageStaff: boolean;
  manageSelf: boolean; actorDiscordId: string;
};
type HistoryEvent = {
  id: string; roleId: string; roleName: string; action: string;
  actorId: string | null; actorName: string; reason: string; source: string; createdAt: string;
};
type MemberProfile = {
  discordId: string; username: string; handle: string; avatar: string;
  isInGuild: boolean; liveStatus: "online" | "left" | "unavailable";
  firstSeenAt: string; lastSeenAt: string; lastRoleSyncAt: string;
  isStaff: boolean; isProtected: boolean; websiteRoles: PhoenixRole[];
  currentRoles: { id: string; name: string; color: string }[];
  history: HistoryEvent[]; canRestore: boolean; canManageStaff: boolean;
  canManageSelf: boolean; actorDiscordId: string;
};

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
function date(value: string) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString();
}

export function MembersManager() {
  const [members, setMembers] = useState<Member[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState({ count: 0, pages: 0, waiting: false });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function loadDirectory(term = query) {
    setLoading(true);
    try {
      const url = new URL("/api/staff/members", window.location.origin);
      if (term.trim()) url.searchParams.set("q", term.trim());
      const response = await fetch(url, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load the saved member directory.");
      setMembers(data.members || []);
      setRoles(data.roles || []);
      setCapabilities(data.capabilities || null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load the saved member directory.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadDirectory(query); }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  async function openProfile(member: Member) {
    setSelectedId(member.discordId);
    setProfile(null);
    setProfileLoading(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/staff/members/${encodeURIComponent(member.discordId)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load this member's profile.");
      setProfile(data.member);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load this member's profile.");
    } finally {
      setProfileLoading(false);
    }
  }

  async function scanDirectory() {
    if (scanning) return;
    setScanning(true);
    setMessage(null);
    setScanProgress({ count: 0, pages: 0, waiting: false });
    const scanId = crypto.randomUUID();
    const seen = new Set<string>();
    let after: string | null = null;
    let count = 0;
    let pages = 0;
    let scanStarted = false;
    try {
      const started = await fetch("/api/staff/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "scan_start", scanId }),
      });
      const startedData = await started.json().catch(() => ({}));
      if (!started.ok) throw new Error(started.status === 409 ? "A Discord-wide scan is already running. Please wait for it to finish." : String(startedData.error || "Could not start directory sync."));
      scanStarted = true;
      while (true) {
        let response: Response;
        let data: Record<string, unknown>;
        while (true) {
          response = await fetch("/api/staff/members", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "scan_page", scanId, after }),
          });
          data = await response.json().catch(() => ({}));
          if (response.status === 429) {
            const delayMs = Math.max(1000, Number(data.retryAfterMs || response.headers.get("Retry-After") || 1) * (data.retryAfterMs ? 1 : 1000));
            setScanProgress({ count, pages, waiting: true });
            await wait(delayMs + 150);
            continue;
          }
          break;
        }
        if (!response.ok) throw new Error(String(data.error || "Discord member scan failed."));
        count += Number(data.count || 0);
        pages += 1;
        setScanProgress({ count, pages, waiting: false });
        const next = typeof data.nextAfter === "string" ? data.nextAfter : null;
        if (!next) break;
        if (seen.has(next) || next === after) throw new Error("Discord returned a repeated pagination cursor; scan stopped safely.");
        seen.add(next);
        after = next;
        const waitMs = Number(data.waitMs || 0);
        if (waitMs > 0) {
          setScanProgress({ count, pages, waiting: true });
          await wait(waitMs);
        }
      }

      const complete = await fetch("/api/staff/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "scan_complete", scanId }),
      });
      const completeData = await complete.json().catch(() => ({}));
      if (!complete.ok) throw new Error(String(completeData.error || "Could not finalize the directory scan."));
      await loadDirectory(query);
      setMessage(`Directory updated: ${count.toLocaleString()} Discord members checked across ${pages.toLocaleString()} page(s). Role history was preserved.`);
    } catch (error) {
      if (scanStarted) {
        await fetch("/api/staff/members", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "scan_abort", scanId }),
        }).catch(() => undefined);
      }
      await loadDirectory(query);
      setMessage(error instanceof Error ? error.message : "The directory scan failed. Existing records were kept.");
    } finally {
      setScanning(false);
      setScanProgress({ count, pages, waiting: false });
    }
  }

  const filtered = useMemo(() => members, [members]);

  async function mutateWebsiteRole(action: "assign" | "remove") {
    if (!profile || !selectedRole || reason.trim().length < 3) {
      setMessage("Choose a Phoenix role and enter a reason (at least 3 characters).");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/staff/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ discordId: profile.discordId, roleId: selectedRole, action, reason: reason.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errors: Record<string, string> = {
          discord_role_not_linked: "This Phoenix role is not linked to a Discord role. Import the matching Discord role in Manage Site Roles first.",
          discord_not_configured: "Discord role sync is unavailable because the bot token or guild ID is missing.",
          discord_member_not_in_guild: "This member is no longer in the Discord server.",
          discord_role_not_found: "The mapped Discord role no longer exists. Re-import or relink the role.",
          discord_bot_missing_permissions: "The Phoenix bot cannot manage this role. Give it Manage Roles and move its highest role above the target role.",
          discord_request_failed: "Could not reach Discord. No Phoenix role change was saved.",
          discord_role_update_failed: "Discord rejected the role change. Check the bot's permissions and role hierarchy.",
          role_database_update_failed: "Discord was updated, but Phoenix could not save the change. Please refresh and verify both systems.",
        };
        throw new Error(errors[data.error || ""] || data.message || data.error || "The Phoenix role change failed.");
      }
      setReason("");
      await openProfile({ ...members.find((item) => item.discordId === profile.discordId)!, discordId: profile.discordId } as Member);
      await loadDirectory(query);
      setMessage(action === "assign" ? "Phoenix role assigned on the website and Discord." : "Phoenix role removed from the website and Discord.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The role change failed.");
    } finally {
      setBusy(false);
    }
  }

  async function restoreDiscordRole(roleId: string, roleName: string) {
    if (!profile || reason.trim().length < 3) {
      setMessage("Enter a reason for restoring this Discord role (at least 3 characters).");
      return;
    }
    if (!window.confirm(`Restore the Discord role “${roleName}” to ${profile.username}?`)) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/staff/members/${encodeURIComponent(profile.discordId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore_role", roleId, reason: reason.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Discord role restoration failed.");
      setReason("");
      const selected = members.find((item) => item.discordId === profile.discordId);
      if (selected) await openProfile(selected);
      setMessage(`Restored Discord role: ${roleName}. The action was added to the audit history.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Discord role restoration failed.");
    } finally {
      setBusy(false);
    }
  }

  const currentRoleIds = new Set(profile?.currentRoles.map((role) => role.id) || []);
  const latestEventIds = new Map<string, string>();
  for (const event of profile?.history || []) {
    if (!latestEventIds.has(event.roleId)) latestEventIds.set(event.roleId, event.id);
  }
  const isSelectedSelf = profile?.discordId === capabilities?.actorDiscordId;
  const canEditProfile = !!profile && !profile.isProtected
    && (isSelectedSelf ? !!capabilities?.manageSelf : (!profile.isStaff || !!capabilities?.manageStaff));

  return (
    <section className="members-manager">
      <header className="members-hero">
        <div>
          <span className="members-kicker">COMMUNITY / MEMBER RECORDS</span>
          <h2>Manage <span>members</span></h2>
          <p>Search the saved directory instantly. Discord roles are only checked when you open an individual profile or run a deliberate directory sync.</p>
        </div>
        <div className="members-count">
          <strong>{members.length.toLocaleString()}</strong>
          <span>SAVED MATCHING RECORDS</span>
        </div>
      </header>

      <div className="members-toolbar">
        <label className="members-search">
          <span>Search saved members</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Username, display name or Discord ID..." />
        </label>
        <button type="button" className="btn btn-secondary btn-small" onClick={() => void scanDirectory()} disabled={scanning}>
          {scanning ? "Syncing…" : "↻ Sync Discord directory"}
        </button>
      </div>

      {scanning ? (
        <p className="members-message" role="status">
          {scanProgress.waiting ? "Respecting Discord's rate limits…" : "Updating saved member and role snapshots…"}
          {" "}{scanProgress.count.toLocaleString()} checked across {scanProgress.pages} page(s).
        </p>
      ) : null}
      {message ? <p className="members-message" role="status">{message}</p> : null}

      <div className="members-directory-layout">
        <div className="members-directory">
          <div className="members-toolbar">
            <span className="members-kicker">{loading ? "LOADING SAVED RECORDS…" : `${filtered.length.toLocaleString()} SAVED MATCHES`}</span>
          </div>
          {filtered.length ? (
            <div className="members-list">
              {filtered.map((member) => (
                <button type="button" className={`member-card member-card-selectable${selectedId === member.discordId ? " is-selected" : ""}`}
                  key={member.discordId} onClick={() => void openProfile(member)}>
                  <div className="member-identity">
                    {member.avatar ? <img src={member.avatar} alt="" /> : <span className="member-avatar-fallback">{member.username.slice(0, 1).toUpperCase()}</span>}
                    <div>
                      <strong>{member.username}</strong>
                      <small>@{member.handle} · {member.discordId}</small>
                    </div>
                  </div>
                  <div className="member-role-list">
                    {member.roles.length ? member.roles.map((role) => <span key={role.id} style={{ borderColor: role.color, color: role.color }}>{role.name}</span>) : <small>No Phoenix access roles</small>}
                  </div>
                  <div className="member-row-meta">
                    <span className={member.isInGuild ? "is-online" : "is-left"}>{member.isInGuild ? "In server" : "Left server"}</span>
                    {member.isStaff ? <span>Staff</span> : null}
                    {member.isProtected ? <span>Protected</span> : null}
                  </div>
                  <span className="member-open-label">Open profile →</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="members-empty">
              {loading ? "Loading saved member records…" : query.trim() ? "No saved members match this search." : "The member directory is empty. Run a Discord sync to create its first snapshot."}
            </div>
          )}
        </div>

        <aside className="member-profile-panel">
          {!selectedId ? (
            <div className="member-profile-empty"><span>◎</span><strong>Select a member</strong><p>Opening a profile performs a live role check for that member only and loads their role history.</p></div>
          ) : profileLoading ? (
            <div className="member-profile-empty"><span>◌</span><strong>Loading member profile…</strong><p>Checking this member's current Discord roles and audit history.</p></div>
          ) : profile ? (
            <>
              <div className="member-profile-head">
                <div className="member-identity">
                  {profile.avatar ? <img src={profile.avatar} alt="" /> : <span className="member-avatar-fallback">{profile.username.slice(0, 1).toUpperCase()}</span>}
                  <div><strong>{profile.username}</strong><small>@{profile.handle} · {profile.discordId}</small></div>
                </div>
                <button type="button" className="btn btn-ghost btn-small" onClick={() => { setSelectedId(null); setProfile(null); }}>Close</button>
              </div>
              <div className="member-profile-status">
                <span className={profile.liveStatus === "online" ? "is-online" : profile.liveStatus === "left" ? "is-left" : ""}>
                  {profile.liveStatus === "online" ? "Live Discord status: in server" : profile.liveStatus === "left" ? "Member has left the server" : "Live Discord check unavailable"}
                </span>
                <small>First seen {date(profile.firstSeenAt)}</small>
                <small>Last seen {date(profile.lastSeenAt)}</small>
                <small>Last role snapshot {date(profile.lastRoleSyncAt)}</small>
              </div>

              <section className="member-profile-section">
                <div className="member-section-title"><h3>Current Discord roles</h3><span>{profile.currentRoles.length}</span></div>
                {profile.currentRoles.length ? <div className="member-role-list">
                  {profile.currentRoles.map((role) => <span key={role.id} style={{ borderColor: role.color, color: role.color }}>{role.name}</span>)}
                </div> : <p className="member-muted">{profile.liveStatus === "left" ? "No current server roles because this member has left." : "No roles found, or Discord could not be reached."}</p>}
              </section>

              <section className="member-profile-section">
                <div className="member-section-title"><h3>Phoenix access roles</h3><span>{profile.websiteRoles.length}</span></div>
                {profile.websiteRoles.length ? <div className="member-role-list">
                  {profile.websiteRoles.map((role) => <span key={role.id} style={{ borderColor: role.color, color: role.color }}>{role.name}</span>)}
                </div> : <p className="member-muted">No Phoenix access roles assigned.</p>}
                {canEditProfile ? (
                  <div className="member-role-editor">
                    <select aria-label="Phoenix role" value={selectedRole} onChange={(event) => setSelectedRole(event.target.value)}>
                      <option value="">Choose a Phoenix role…</option>
                      {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                    </select>
                    <div className="member-role-actions">
                      <button type="button" className="btn btn-primary btn-small" disabled={!capabilities?.assign || busy || !selectedRole} onClick={() => void mutateWebsiteRole("assign")}>Assign on website + Discord</button>
                      <button type="button" className="btn btn-ghost btn-small" disabled={!capabilities?.remove || busy || !selectedRole || !profile.websiteRoles.some((role) => role.id === selectedRole)} onClick={() => void mutateWebsiteRole("remove")}>Remove from website + Discord</button>
                    </div>
                  </div>
                ) : <p className="member-muted">Role changes are restricted by your member-management permissions.</p>}
              </section>

              <section className="member-profile-section">
                <div className="member-section-title"><h3>Role activity history</h3><span>{profile.history.length}</span></div>
                <label className="member-reason-field">
                  <span>Reason for your next role action</span>
                  <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={2} maxLength={500} placeholder="Explain why this role is being assigned or restored…" />
                </label>
                {profile.history.length ? (
                  <>
                  <div className="member-timeline">
                    {profile.history.slice(0, 3).map((event) => {
                      const removed = event.action === "removed";
                      const restorable = removed && latestEventIds.get(event.roleId) === event.id && profile.canRestore && !currentRoleIds.has(event.roleId) && profile.liveStatus === "online" && !profile.isProtected
                        && (isSelectedSelf ? profile.canManageSelf : (!profile.isStaff || profile.canManageStaff));
                      return (
                        <article className="member-timeline-item" key={event.id}>
                          <span className={`member-event-dot ${removed ? "is-removed" : "is-added"}`} />
                          <div className="member-event-content">
                            <div className="member-event-heading">
                              <strong>{event.roleName}</strong>
                              <span>{event.action === "restored" ? "RESTORED" : event.action.toUpperCase()}</span>
                            </div>
                            <p>{event.action === "removed" ? "Role removed" : event.action === "restored" ? "Role restored" : "Role added"} by <strong>{event.actorName}</strong></p>
                            <p className="member-event-reason">{event.reason || "No reason recorded."}</p>
                            <small>{date(event.createdAt)} · {event.source.replaceAll("_", " ")}</small>
                            {restorable ? <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => void restoreDiscordRole(event.roleId, event.roleName)}>Restore Discord role</button> : null}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  <Link className="btn btn-secondary btn-small" href={`/staff/logs?user=${encodeURIComponent(profile.discordId)}`}>Check more in activity logs →</Link>
                  </>
                ) : <p className="member-muted">No role changes have been recorded yet. The first directory scan creates a baseline; later differences and moderator audit entries appear here. <Link href={`/staff/logs?user=${encodeURIComponent(profile.discordId)}`}>Check this member’s activity logs</Link>.</p>}
              </section>
            </>
          ) : <div className="member-profile-empty"><strong>Profile unavailable</strong><p>Try selecting this member again.</p></div>}
        </aside>
      </div>

      <p className="members-footnote">Searching reads only saved member records. A directory sync compares role snapshots and keeps departed members. Opening a profile checks one member live and imports available Discord audit-log entries, including the moderator and reason where Discord provides them.</p>
    </section>
  );
}
