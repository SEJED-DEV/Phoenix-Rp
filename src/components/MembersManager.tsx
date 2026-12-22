"use client";

import { useEffect, useMemo, useState } from "react";

type Member = {
  discordId: string;
  username: string;
  handle?: string;
  avatar: string;
  lastLoginAt: string | null;
  roles: { id: string; name: string; color: string; icon: string | null }[];
  isStaff: boolean;
  isProtected?: boolean;
  isRegistered?: boolean;
};
type Role = { id: string; name: string; color: string; permissions: string[] };
type Capabilities = { view: boolean; assign: boolean; remove: boolean; manageStaff: boolean; manageSelf: boolean; legacy: boolean; actorDiscordId: string };
type MemberPage = {
  members?: Member[];
  nextAfter?: string | null;
  waitMs?: number;
  roles?: Role[];
  capabilities?: Capabilities;
  error?: string;
  retryAfterMs?: number;
};

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function MembersManager() {
  const [members, setMembers] = useState<Member[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [scanProgress, setScanProgress] = useState({ count: 0, pages: 0, waiting: false, complete: false });
  const [visibleLimit, setVisibleLimit] = useState(100);

  async function load() {
    setLoading(true);
    setMembers([]);
    setRoles([]);
    setMessage(null);
    setScanProgress({ count: 0, pages: 0, waiting: false, complete: false });

    const collected: Member[] = [];
    const seenCursors = new Set<string>();
    let after: string | null = null;
    let pages = 0;

    try {
      while (true) {
        const url = new URL("/api/staff/members", window.location.origin);
        if (after) url.searchParams.set("after", after);

        let response: Response;
        let data: MemberPage;
        while (true) {
          response = await fetch(url, { cache: "no-store" });
          data = await response.json().catch(() => ({} as MemberPage));
          if (response.status === 429 && data.error === "discord_rate_limited") {
            const waitMs = Math.max(1000, data.retryAfterMs || Number(response.headers.get("Retry-After") || 1) * 1000);
            setScanProgress({ count: collected.length, pages, waiting: true, complete: false });
            await delay(waitMs + 150);
            continue;
          }
          break;
        }

        if (!response.ok) {
          const messages: Record<string, string> = {
            members_intent_required: "Enable the Server Members Intent for the Phoenix Discord bot, then try again.",
            discord_not_configured: "Discord bot token or guild ID is missing on the server.",
            discord_request_failed: "Discord could not return the full member list. Try refreshing the scan.",
            forbidden: "You do not have permission to view the server directory.",
          };
          throw new Error(messages[data.error || ""] || data.error || "Could not load Discord members.");
        }

        const pageMembers = data.members || [];
        collected.push(...pageMembers);
        pages += 1;
        if (data.roles) setRoles(data.roles);
        if (data.capabilities) setCapabilities(data.capabilities);
        setScanProgress({ count: collected.length, pages, waiting: false, complete: false });

        const nextAfter = data.nextAfter || null;
        if (!nextAfter) break;
        if (seenCursors.has(nextAfter) || nextAfter === after) {
          throw new Error("Discord returned a repeated pagination cursor. The scan was stopped to avoid looping.");
        }
        seenCursors.add(nextAfter);
        after = nextAfter;

        if (data.waitMs && data.waitMs > 0) {
          setScanProgress({ count: collected.length, pages, waiting: true, complete: false });
          await delay(data.waitMs);
        }
      }

      setMembers(collected);
      setScanProgress({ count: collected.length, pages, waiting: false, complete: true });
      setVisibleLimit(100);
      setMessage(`Server scan complete: ${collected.length.toLocaleString()} members checked across ${pages.toLocaleString()} Discord page(s).`);
    } catch (error) {
      setMembers(collected);
      setMessage(error instanceof Error
        ? `Scan stopped after ${collected.length.toLocaleString()} members: ${error.message}`
        : "The Discord member scan failed.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return members;
    return members.filter((member) =>
      member.username.toLowerCase().includes(term)
      || member.handle?.toLowerCase().includes(term)
      || member.discordId.includes(term)
    );
  }, [members, query]);
  const visibleMembers = filtered.slice(0, visibleLimit);

  async function mutate(member: Member, action: "assign" | "remove") {
    const roleId = selectedRoles[member.discordId];
    if (!roleId) { setMessage("Choose a role first."); return; }
    setBusy(member.discordId);
    setMessage(null);
    try {
      const response = await fetch("/api/staff/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ discordId: member.discordId, roleId, action }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const messages: Record<string, string> = {
          permission_required: "You do not have the permission required for this action.",
          self_management_forbidden: "You cannot change your own roles. A separate self-management permission is required.",
          staff_management_forbidden: "Changing another staff member's roles requires the Manage other staff members permission.",
          protected_member: "The Owner account is protected.",
          role_exceeds_actor_access: "You cannot grant a role with permissions you do not hold.",
          role_not_assignable: "This role is protected or inactive.",
          member_not_found: "This member must sign in once before Phoenix staff roles can be assigned.",
        };
        throw new Error(messages[data.error] || data.error || "The role change failed.");
      }
      setMessage(action === "assign" ? `Assigned role to ${member.username}.` : `Removed role from ${member.username}.`);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The role change failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="members-manager">
      <header className="members-hero">
        <div>
          <span className="members-kicker">COMMUNITY / LIVE DISCORD DIRECTORY</span>
          <h2>Manage <span>members</span></h2>
          <p>Scan every member in the connected Phoenix Discord server, including people who have never signed into the website. Phoenix staff-role assignments remain protected by your permissions.</p>
        </div>
        <div className="members-count"><strong>{scanProgress.count.toLocaleString()}</strong><span>{scanProgress.complete ? "SERVER MEMBERS SCANNED" : "MEMBERS SCANNED SO FAR"}</span></div>
      </header>

      <div className="members-toolbar">
        <label className="members-search">
          <span>Search server members</span>
          <input value={query} onChange={(event) => { setQuery(event.target.value); setVisibleLimit(100); }} placeholder="Username, display name or Discord ID..." />
        </label>
        <button type="button" className="btn btn-secondary btn-small" onClick={() => void load()} disabled={loading}>↻ {loading ? "Scanning…" : "Rescan server"}</button>
      </div>

      {loading ? (
        <p className="members-message" role="status">
          {scanProgress.waiting
            ? `Respecting Discord's rate limit… ${scanProgress.count.toLocaleString()} members scanned.`
            : `Scanning the Discord server… ${scanProgress.count.toLocaleString()} members checked across ${scanProgress.pages} page(s).`}
        </p>
      ) : null}
      {message ? <p className="members-message" role="status">{message}</p> : null}

      {!loading && filtered.length ? (
        <>
          <div className="members-toolbar"><span className="members-kicker">SHOWING {visibleMembers.length.toLocaleString()} OF {filtered.length.toLocaleString()} MATCHING MEMBERS</span></div>
          <div className="members-list">
            {visibleMembers.map((member) => {
              const selectedRole = selectedRoles[member.discordId] || "";
              const isSelf = member.discordId === capabilities?.actorDiscordId;
              const canEditTarget = member.isRegistered !== false && !member.isProtected && (isSelf ? !!capabilities?.manageSelf : (!member.isStaff || !!capabilities?.manageStaff));
              return (
                <article className="member-card" key={member.discordId}>
                  <div className="member-identity">
                    {member.avatar ? <img src={member.avatar} alt="" /> : <span className="member-avatar-fallback">{member.username.slice(0, 1).toUpperCase()}</span>}
                    <div><strong>{member.username}</strong><small>{member.handle ? `@${member.handle} · ` : ""}{member.discordId}{member.isStaff ? " · STAFF" : ""}{member.isProtected ? " · PROTECTED OWNER" : ""}</small></div>
                  </div>
                  <div className="member-role-list">
                    {member.roles.length ? member.roles.map((role) => <span key={role.id} style={{ borderColor: role.color, color: role.color }}>{role.name}</span>) : <small>No Phoenix roles assigned</small>}
                  </div>
                  <div className="member-controls">
                    <select aria-label={`Role for ${member.username}`} value={selectedRole} onChange={(event) => setSelectedRoles((current) => ({ ...current, [member.discordId]: event.target.value }))}>
                      <option value="">Choose a role…</option>
                      {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                    </select>
                    <button type="button" className="btn btn-primary btn-small" disabled={!capabilities?.assign || !canEditTarget || busy === member.discordId || !selectedRole} onClick={() => void mutate(member, "assign")}>Assign</button>
                    <button type="button" className="btn btn-ghost btn-small" disabled={!capabilities?.remove || !canEditTarget || busy === member.discordId || !selectedRole || !member.roles.some((role) => role.id === selectedRole)} onClick={() => void mutate(member, "remove")}>Remove</button>
                  </div>
                  {!member.isRegistered ? <p className="member-protected-note">This Discord member has not signed into Phoenix yet, so Phoenix staff roles cannot be assigned until an account is linked.</p> : null}
                  {member.isProtected ? <p className="member-protected-note">Protected Owner account. Role changes are disabled.</p> : null}
                  {isSelf && !capabilities?.manageSelf ? <p className="member-protected-note">Your own roles are protected unless the separate self-management permission is explicitly granted.</p> : null}
                  {member.isStaff && !isSelf && !capabilities?.manageStaff ? <p className="member-protected-note">Staff account · requires additional staff-management permission.</p> : null}
                </article>
              );
            })}
          </div>
          {visibleMembers.length < filtered.length ? <div className="members-toolbar"><button type="button" className="btn btn-secondary btn-small" onClick={() => setVisibleLimit((limit) => limit + 100)}>Show 100 more members</button></div> : null}
        </>
      ) : !loading ? <div className="members-empty">No members match this search.</div> : null}

      <p className="members-footnote">The scan follows Discord's cursor pagination and waits when Discord reports an exhausted rate-limit bucket. It does not use the website's registered-user list as a substitute for server membership. Self-role changes, staff protections, and the protected Owner account are enforced by the server.</p>
    </section>
  );
}
