"use client";

import { useMemo, useState } from "react";
import { RoleIcon } from "@/components/RoleIcon";
import type { DiscordRole } from "@/lib/discord-roles";
import { ALL_PERMISSIONS, PERMISSION_DESCRIPTIONS, PERMISSION_LABELS, ROLE_ICONS, isProtectedRoleName } from "@/lib/staff/constants";
import { clientLog } from "@/lib/client-log";

export type RoleRow = {
  id: string;
  name: string;
  color: string;
  icon: string | null;
  description: string;
  locked: boolean;
  is_system: boolean;
  is_active?: boolean;
  discord_role_id?: string | null;
  sort_order: number;
  permissions: string[];
};

type SyncState = { last_completed_at?: string | null; last_error?: string | null; locked_until?: string | null } | null;

const emptyDraft = { name: "", color: "#8aa0b8", icon: "user", description: "", permissions: ["panel.access"] as string[] };

export function RolesManager({
  initialRoles,
  discordRoles = [],
  initialSyncState = null,
}: {
  initialRoles: RoleRow[];
  discordRoles?: DiscordRole[];
  initialSyncState?: SyncState;
}) {
  const [roles, setRoles] = useState<RoleRow[]>(initialRoles);
  const [selectedId, setSelectedId] = useState<string>(initialRoles[0]?.id || "");
  const [draft, setDraft] = useState(() => {
    const r = initialRoles[0];
    return r ? { name: r.name, color: r.color, icon: r.icon || "user", description: r.description || "", permissions: r.permissions || [] } : emptyDraft;
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [selectedDiscordIds, setSelectedDiscordIds] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [discordMembers, setDiscordMembers] = useState<{ id: string; username: string; displayName: string; avatar: string }[]>([]);
  const [discordMembersRoleId, setDiscordMembersRoleId] = useState<string | null>(null);
  const [discordMembersBusy, setDiscordMembersBusy] = useState(false);
  const [discordMembersError, setDiscordMembersError] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<SyncState>(initialSyncState);
  const [syncingAll, setSyncingAll] = useState(false);
  const [importingAll, setImportingAll] = useState(false);
  const selected = useMemo(() => roles.find((r) => r.id === selectedId) ?? null, [roles, selectedId]);

  function pick(role: RoleRow) {
    setSelectedId(role.id);
    setDraft({ name: role.name, color: role.color, icon: role.icon || "user", description: role.description || "", permissions: role.permissions || [] });
    setMsg(null);
  }

  function togglePerm(key: string) {
    setDraft((d) => ({ ...d, permissions: d.permissions.includes(key) ? d.permissions.filter((p) => p !== key) : [...d.permissions, key] }));
  }

  async function refresh() {
    const res = await fetch("/api/staff/roles", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json() as { roles?: RoleRow[] };
    if (data.roles) {
      setRoles(data.roles);
      const next = data.roles.find((r) => r.id === selectedId) ?? data.roles[0] ?? null;
      if (next) pick(next);
    }
  }

  async function moveRole(index: number, delta: -1 | 1) {
    const target = roles[index];
    if (!target) return;
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= roles.length) return;
    const next = [...roles];
    const [item] = next.splice(index, 1);
    next.splice(nextIndex, 0, item);
    const orderedIds = next.map((r) => r.id);
    setBusy(true);
    setMsg(null);
    void clientLog("staff.role.reorder.click", { id: target.id, delta });
    try {
      const res = await fetch("/api/staff/roles/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds }),
      });
      const data = await res.json().catch(() => ({} as { error?: string }));
      if (!res.ok) {
        const errors: Record<string, string> = {
          owner_not_first: "Owner must stay first.",
          invalid_order: "Role order is invalid. Refresh and try again.",
          admin_capability_required: "At least one role must keep panel access and role management.",
        };
        setMsg(errors[data.error || ""] || data.error || "Could not reorder roles.");
        return;
      }
      setMsg("Role order saved.");
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function importDiscordRoles() {
    const ids = selectedDiscordIds.filter(Boolean);
    if (!ids.length) return;
    setImporting(true);
    setMsg(null);
    void clientLog("staff.role.import-discord.click", { count: ids.length });
    try {
      const res = await fetch("/api/staff/roles/import-discord", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleIds: ids }),
      });
      const data = await res.json().catch(() => ({} as { error?: string; imported?: number; skipped?: number }));
      if (!res.ok) {
        const errors: Record<string, string> = {
          no_roles_selected: "Select at least one Discord role to import.",
          selected_roles_not_found: "Selected Discord roles were not found on the Discord server (they may be managed/integration roles, or already filtered). Refresh and try again.",
          discord_not_configured: "Discord bot is not configured on the server (missing token/guild ID).",
          discord_request_failed: "Discord role fetch failed. Check bot token/guild ID and bot access.",
        };
        const detail = typeof (data as { requested?: unknown }).requested === "number" ? ` (selected: ${(data as { requested?: number }).requested}, available: ${(data as { available?: number }).available ?? "?"})` : "";
        setMsg((errors[data.error || ""] || data.error || "Could not import Discord roles.") + detail);
        return;
      }
      setMsg(`Imported ${data.imported ?? 0} role(s), skipped ${data.skipped ?? 0}.`);
      setImportOpen(false);
      setSelectedDiscordIds([]);
      await refresh();
    } finally {
      setImporting(false);
    }
  }


  async function importAllDiscordRoles() {
    setImportingAll(true);
    setMsg(null);
    try {
      const response = await fetch("/api/staff/roles/import-discord", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ all: true }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not import Discord roles.");
      await refresh();
      setMsg(`Discord roles imported: ${data.imported ?? 0} new, ${data.linked ?? 0} linked, ${data.skipped ?? 0} already connected.`);
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not import Discord roles.");
    } finally {
      setImportingAll(false);
    }
  }

  async function syncAllDiscordMembers() {
    setSyncingAll(true);
    setMsg(null);
    try {
      const response = await fetch("/api/staff/roles/sync", { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 409) throw new Error("A global Discord sync is already running. Everyone shares the same scan queue.");
        throw new Error(data.error || "Discord role sync failed.");
      }
      const stateResponse = await fetch("/api/staff/roles/sync", { cache: "no-store" });
      const stateData = await stateResponse.json().catch(() => ({}));
      setSyncState(stateData.state || null);
      await refresh();
      setMsg(`Discord sync complete: ${Number(data.count || 0).toLocaleString()} members checked; ${data.imported?.imported ?? 0} roles created and ${data.imported?.linked ?? 0} existing roles linked.`);
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Discord role sync failed.");
    } finally {
      setSyncingAll(false);
    }
  }

  async function viewDiscordMembers() {
    if (!selected) return;
    const roleId = selected.discord_role_id || selected.description.match(/Imported from Discord role (\d{15,22})/)?.[1];
    if (!roleId) return;
    setDiscordMembersBusy(true);
    setDiscordMembersError(null);
    setDiscordMembersRoleId(roleId);
    setDiscordMembers([]);
    try {
      const response = await fetch(`/api/staff/roles/members?roleId=${encodeURIComponent(roleId)}`, { cache: "no-store" });
      const data = await response.json().catch(() => ({} as { error?: string; members?: typeof discordMembers }));
      if (!response.ok) {
        const messages: Record<string, string> = {
          members_intent_required: "Enable the Server Members Intent for the Phoenix Discord bot, then try again.",
          discord_not_configured: "Discord bot token or guild ID is missing on the server.",
          discord_request_failed: "Discord could not return the member list. Check bot access and try again.",
        };
        throw new Error(messages[data.error || ""] || data.error || "Could not load Discord members.");
      }
      setDiscordMembers(data.members || []);
    } catch (error) {
      setDiscordMembersError(error instanceof Error ? error.message : "Could not load Discord members.");
    } finally {
      setDiscordMembersBusy(false);
    }
  }

  async function createRole() {
    setBusy(true); setMsg(null);
    void clientLog("staff.role.create.click", { name: draft.name });
    try {
      const res = await fetch("/api/staff/roles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
      const data = await res.json().catch(() => ({} as { error?: string }));
      if (!res.ok) { setMsg(data.error || "Could not create role."); return; }
      setMsg("Role created.");
      await refresh();
    } finally { setBusy(false); }
  }

  async function saveRole() {
    if (!selected) return;
    if (selected.locked || selected.name === "Owner") { setMsg("Owner role is locked."); return; }
    setBusy(true); setMsg(null);
    void clientLog("staff.role.save.click", { id: selected.id, name: draft.name });
    try {
      const res = await fetch(`/api/staff/roles/${selected.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
      const data = await res.json().catch(() => ({} as { error?: string }));
      if (!res.ok) {
        const messages: Record<string, string> = {
          owner_locked: "Owner role is locked.",
          role_locked: "This default role cannot be renamed.",
          must_keep_one_admin_role: "At least one role must keep panel access and role management.",
        };
        setMsg(messages[data.error || ""] || data.error || "Could not save role.");
        return;
      }
      setMsg("Role saved.");
      await refresh();
    } finally { setBusy(false); }
  }

  async function setRoleActive(active: boolean) {
    if (!selected) return;
    if (selected.locked || selected.name === "Owner" || selected.name === "User") { setMsg("This protected role cannot be disabled."); return; }
    if (!active && !confirm(`Disable "${selected.name}"? Members keep the assignment, but this role will stop granting permissions immediately.`)) return;
    setBusy(true); setMsg(null);
    try {
      const res = await fetch(`/api/staff/roles/${selected.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: active }) });
      const data = await res.json().catch(() => ({} as { error?: string }));
      if (!res.ok) {
        setMsg(data.error === "must_keep_one_admin_role" ? "At least one active role must keep panel access and role management." : data.error || "Could not update role status.");
        return;
      }
      setMsg(active ? "Role enabled. Its permissions are active again." : "Role disabled. Its permissions no longer apply.");
      await refresh();
    } finally { setBusy(false); }
  }

  async function deleteRole() {
    if (!selected) return;
    if (selected.locked || selected.is_system || selected.name === "User" || selected.name === "Owner") { setMsg("This role cannot be deleted."); return; }
    if (!confirm(`Delete role \"${selected.name}\"? Members will lose this role.`)) return;
    setBusy(true); setMsg(null);
    void clientLog("staff.role.delete.click", { id: selected.id, name: selected.name });
    try {
      const res = await fetch(`/api/staff/roles/${selected.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({} as { error?: string }));
      if (!res.ok) {
        setMsg(data.error === "must_keep_one_admin_role"
          ? "At least one role must keep panel access and role management."
          : (data.error || "Could not delete role."));
        return;
      }
      setMsg("Role deleted.");
      setSelectedId("");
      await refresh();
    } finally { setBusy(false); }
  }

  const locked = !!selected && (selected.locked || selected.name === "Owner");
  const importedDiscordRoleId = selected?.discord_role_id || selected?.description.match(/Imported from Discord role (\d{15,22})/)?.[1] || null;

  return (
    <div className="cc-grid roles-admin">
      <header className="roles-admin-hero">
        <div><span className="roles-admin-eyebrow">ACCESS CONTROL / DIRECTORY</span><h2>Roles <span>&amp; permissions</span></h2><p>Shape your staff structure, define access boundaries, and keep Discord roles in sync.</p></div>
        <div className="roles-admin-summary"><strong>{roles.length.toString().padStart(2, "0")}</strong><span>CONFIGURED ROLES</span><i>●</i><span>LIVE DIRECTORY</span></div>
      </header>
      <section className="card cc-panel roles-panel roles-list-panel">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <div>
            <p className="section-kicker">GLOBAL DISCORD SYNC</p>
            <h2 className="card-title" style={{ marginTop: 8 }}>Automatic role synchronisation</h2>
            <p className="panel-muted" style={{ marginTop: 6 }}>All server members are checked once every 24 hours. Manual requests use the same global lock, so simultaneous scans from different staff members cannot overlap.</p>
            <p className="panel-muted" style={{ marginTop: 6 }}>Last completed: {syncState?.last_completed_at ? syncState.last_completed_at.replace("T", " ").slice(0, 16) + " UTC" : "Not yet synchronised"}{syncState?.last_error ? ` · Last error: ${syncState.last_error}` : ""}</p>
          </div>
          <button type="button" className="btn btn-primary btn-small" onClick={() => void syncAllDiscordMembers()} disabled={syncingAll}>
            {syncingAll ? "Synchronising server…" : "Sync all members now"}
          </button>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap", marginTop: 18 }}>
          <div>
            <p className="section-kicker">DIRECTORY</p>
            <h2 className="card-title" style={{ marginTop: 8 }}>All roles</h2>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => { setSelectedId(""); setDraft({ ...emptyDraft }); setMsg(null); }}>New role</button>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => void importAllDiscordRoles()} disabled={importingAll || !discordRoles.length}>
              {importingAll ? "Importing all…" : "Import all Discord roles"}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => setImportOpen((open) => !open)}
              disabled={!discordRoles.length}
              aria-expanded={importOpen}
            >
              Select specific roles
            </button>
          </div>
        </div>
                <div className="cc-role-list">
          {roles.map((r, index) => {
            const ownerRole = r.locked || r.name === "Owner";
            return (
              <div key={r.id} className={`cc-role-row ${selectedId === r.id ? "is-active" : ""} ${r.is_active === false ? "is-disabled" : ""}`}>
                <button type="button" className="cc-role-select" onClick={() => pick(r)}>
                  <span className="cc-role-icon" style={{ color: r.color, borderColor: `color-mix(in srgb, ${r.color} 35%, transparent)`, background: `color-mix(in srgb, ${r.color} 12%, transparent)` }}>
                    <RoleIcon name={r.icon || "user"} size={16} />
                  </span>
                  <span className="cc-role-row-main">
                    <span className="cc-role-row-name">{r.name}</span>
                    <span className="cc-role-row-meta">{r.permissions.length} perms · {r.is_active === false ? "disabled" : "active"}{r.locked ? " · locked" : r.is_system ? " · system" : ""}</span>
                  </span>
                </button>
                <div className="cc-role-order">
                  <button type="button" className="cc-role-move" aria-label={`Move ${r.name} up`} disabled={busy || ownerRole || index === 0} onClick={(e) => { e.stopPropagation(); void moveRole(index, -1); }}>↑</button>
                  <button type="button" className="cc-role-move" aria-label={`Move ${r.name} down`} disabled={busy || ownerRole || index === roles.length - 1} onClick={(e) => { e.stopPropagation(); void moveRole(index, 1); }}>↓</button>
                </div>
              </div>
            );
          })}
        </div>

        {importOpen ? (
          <div style={{ marginTop: 16 }}>
            <p className="panel-muted">Select Discord roles to bring into the staff panel. Existing names are skipped.</p>
            <div className="cc-perm-list" style={{ marginTop: 10 }}>
              {discordRoles.map((role) => (
                <label key={role.id} className="cc-perm-item">
                  <input
                    type="checkbox"
                    checked={selectedDiscordIds.includes(role.id)}
                    onChange={() => setSelectedDiscordIds((ids) =>
                      ids.includes(role.id) ? ids.filter((id) => id !== role.id) : [...ids, role.id]
                    )}
                    disabled={importing || isProtectedRoleName(role.name)}
                  />
                  <span>
                    <span className="cc-perm-name">{role.name}</span>
                    <span className="cc-perm-key">Discord role · {role.color}</span>
                  </span>
                </label>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-primary btn-small"
              style={{ marginTop: 12 }}
              onClick={() => void importDiscordRoles()}
              disabled={importing || !selectedDiscordIds.length}
            >
              {importing ? "Importing..." : "Import selected roles"}
            </button>
          </div>
        ) : null}
      </section>

      <section className="card cc-panel roles-panel roles-editor-panel">
        <p className="section-kicker">ROLE CONFIGURATION</p>
        <div className="roles-editor-heading"><h2 className="card-title" style={{ marginTop: 8 }}>{selected ? selected.name : "New role"}</h2>{selected ? <span className={`roles-state ${selected.is_active === false ? "is-disabled" : "is-active"}`}>{selected.is_active === false ? "DISABLED" : "ACTIVE"}</span> : <span className="roles-state is-new">NEW ROLE</span>}</div>
        {locked ? <p className="panel-muted" style={{ marginTop: 8 }}>Owner role is locked and cannot be edited or removed.</p> : null}
        {importedDiscordRoleId ? (
          <section className="discord-role-members">
            <div className="discord-role-members-head">
              <div><strong>Discord members</strong><small>Live membership from the linked Discord role</small></div>
              <button type="button" className="btn btn-secondary btn-small" onClick={() => void viewDiscordMembers()} disabled={discordMembersBusy}>{discordMembersBusy ? "Loading…" : "Load members"}</button>
            </div>
            {discordMembersRoleId === importedDiscordRoleId ? (
              discordMembersBusy ? <p className="panel-muted">Fetching members from Discord…</p>
              : discordMembersError ? <p className="panel-muted">{discordMembersError}</p>
              : discordMembers.length ? <div className="discord-role-member-list">{discordMembers.map((member) => <div key={member.id}><img src={member.avatar} alt="" /><span><strong>{member.displayName}</strong><small>@{member.username} · {member.id}</small></span></div>)}</div>
              : <p className="panel-muted">Load the live Discord member list for this role.</p>
            ) : <p className="panel-muted">Load the live Discord member list for this role.</p>}
          </section>
        ) : null}

        {selected?.is_active === false ? <p className="role-disabled-notice">This role is disabled. Its assigned members do not receive permissions from it.</p> : null}
        {selected?.name === "User" ? <p className="panel-muted" style={{ marginTop: 8 }}>User is the default role. It can be restyled but cannot be renamed or deleted. Keep at least one role with admin/staff permissions.</p> : null}

        <div className="cc-form-grid">
          <label className="cc-field">
            <span>Name</span>
            <input className="cc-input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} disabled={locked || selected?.name === "User" || busy} maxLength={40} />
          </label>
          <label className="cc-field">
            <span>Color</span>
            <div className="cc-color-row">
              <input type="color" className="cc-color" value={draft.color} onChange={(e) => setDraft({ ...draft, color: e.target.value })} disabled={locked || busy} />
              <input className="cc-input" value={draft.color} onChange={(e) => setDraft({ ...draft, color: e.target.value })} disabled={locked || busy} maxLength={7} />
            </div>
          </label>
        </div>

        <label className="cc-field">
          <span>Description</span>
          <input className="cc-input" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} disabled={locked || busy} maxLength={160} />
        </label>

        <div className="cc-field">
          <span>Icon</span>
          <div className="cc-icon-picks">
            {ROLE_ICONS.map((icon) => (
              <button type="button" key={icon} className={`cc-icon-pick ${draft.icon === icon ? "is-active" : ""}`} onClick={() => setDraft({ ...draft, icon })} disabled={locked || busy} aria-label={icon} title={icon}>
                <RoleIcon name={icon} size={16} />
              </button>
            ))}
          </div>
        </div>

        <div className="cc-field">
          <span>Permissions</span>
          <div className="cc-perm-list">
            {ALL_PERMISSIONS.filter((p) => !p.startsWith("applications.")).map((p) => (
              <label key={p} className="cc-perm-item">
                <input type="checkbox" checked={draft.permissions.includes(p)} onChange={() => togglePerm(p)} disabled={locked || busy} />
                <span><span className="cc-perm-name">{PERMISSION_LABELS[p]}</span><span className="cc-perm-key">{PERMISSION_DESCRIPTIONS[p as keyof typeof PERMISSION_DESCRIPTIONS]}</span></span>
              </label>
            ))}
            <details className="cc-perm-group" open>
              <summary><span><strong>Applications</strong><small>Choose exactly what this role can do</small></span><span className="cc-perm-group-count">{draft.permissions.filter((p) => p.startsWith("applications.")).length} selected</span></summary>
              <div className="cc-perm-group-items">
                {ALL_PERMISSIONS.filter((p) => p.startsWith("applications.")).map((p) => (
                  <label key={p} className="cc-perm-item">
                    <input type="checkbox" checked={draft.permissions.includes(p)} onChange={() => togglePerm(p)} disabled={locked || busy} />
                    <span><span className="cc-perm-name">{PERMISSION_LABELS[p]}</span><span className="cc-perm-key">{PERMISSION_DESCRIPTIONS[p as keyof typeof PERMISSION_DESCRIPTIONS]}</span></span>
                  </label>
                ))}
              </div>
            </details>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
          {selected ? (
            <>
              <button type="button" className="btn btn-primary btn-small" onClick={() => void saveRole()} disabled={busy || locked}>{busy ? "Saving..." : "Save role"}</button>
              {!selected.locked && selected.name !== "Owner" && selected.name !== "User" ? <><button type="button" className="btn btn-ghost btn-small" onClick={() => void setRoleActive(selected.is_active === false)} disabled={busy}>{selected.is_active === false ? "Enable role" : "Disable role"}</button><button type="button" className="btn btn-ghost btn-small" onClick={() => void deleteRole()} disabled={busy}>Delete role</button></> : null}
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-small" onClick={() => void createRole()} disabled={busy || !draft.name.trim()}>{busy ? "Creating..." : "Create role"}</button>
          )}
        </div>
        {msg ? <p className="panel-muted" style={{ marginTop: 12 }}>{msg}</p> : null}
      </section>
    </div>
  );
}
