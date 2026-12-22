"use client";

import { useEffect, useMemo, useState } from "react";

type Member = {
  discordId: string;
  username: string;
  avatar: string;
  lastLoginAt: string | null;
  roles: { id: string; name: string; color: string; icon: string | null }[];
  isStaff: boolean;
};
type Role = { id: string; name: string; color: string; permissions: string[] };
type Capabilities = { view: boolean; assign: boolean; remove: boolean; manageStaff: boolean; manageSelf: boolean; legacy: boolean; actorDiscordId: string };

export function MembersManager() {
  const [members, setMembers] = useState<Member[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/staff/members", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load members.");
      setMembers(data.members || []);
      setRoles(data.roles || []);
      setCapabilities(data.capabilities || null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load members.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return members;
    return members.filter((member) => member.username.toLowerCase().includes(term) || member.discordId.includes(term));
  }, [members, query]);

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
          member_not_found: "Member not found.",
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
        <div><span className="members-kicker">COMMUNITY / DIRECTORY</span><h2>Manage <span>members</span></h2><p>Inspect member accounts and manage Phoenix staff-role assignments within your permission boundaries.</p></div>
        <div className="members-count"><strong>{members.length.toLocaleString()}</strong><span>REGISTERED MEMBERS</span></div>
      </header>
      <div className="members-toolbar">
        <label className="members-search"><span>Search members</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Username or Discord ID..." /></label>
        <button type="button" className="btn btn-secondary btn-small" onClick={() => void load()} disabled={loading}>↻ Refresh</button>
      </div>
      {message ? <p className="members-message" role="status">{message}</p> : null}
      {loading ? <div className="members-empty">Loading member directory…</div> : filtered.length ? (
        <div className="members-list">
          {filtered.map((member) => {
            const selectedRole = selectedRoles[member.discordId] || "";
            const isSelf = member.discordId === capabilities?.actorDiscordId;
            const canEditTarget = isSelf ? !!capabilities?.manageSelf : (!member.isStaff || !!capabilities?.manageStaff);
            return (
              <article className="member-card" key={member.discordId}>
                <div className="member-identity">
                  {member.avatar ? <img src={member.avatar} alt="" /> : <span className="member-avatar-fallback">{member.username.slice(0, 1).toUpperCase()}</span>}
                  <div><strong>{member.username}</strong><small>{member.discordId}{member.isStaff ? " · STAFF" : ""}</small></div>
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
                {isSelf && !capabilities?.manageSelf ? <p className="member-protected-note">Your own roles are protected unless you hold the separate self-management permission.</p> : null}{member.isStaff && !isSelf && !capabilities?.manageStaff ? <p className="member-protected-note">Staff account · requires additional staff-management permission.</p> : null}
              </article>
            );
          })}
        </div>
      ) : <div className="members-empty">No members match this search.</div>}
      <p className="members-footnote">Self-role changes are blocked by the server unless the separate self-management permission is explicitly granted. The Owner account and protected roles cannot be changed here.</p>
    </section>
  );
}
