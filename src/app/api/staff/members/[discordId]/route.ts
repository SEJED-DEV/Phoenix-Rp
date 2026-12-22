import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { PERMISSIONS } from "@/lib/staff/constants";
import { discordApiFetch, fetchDiscordRoles, type DiscordRole } from "@/lib/discord-roles";
import { listStaffRoles } from "@/lib/staff/roles";
import { saveDiscordMemberSnapshot } from "@/lib/member-directory";
import { markDiscordMembersDeparted } from "@/lib/discord-role-sync";
import { logEvent } from "@/lib/audit";

type Params = { params: Promise<{ discordId: string }> };
type AuditEntry = {
  id: string; action_type: number; target_id?: string | null; user_id?: string | null;
  reason?: string | null; changes?: Array<{ key?: string; new_value?: unknown }>;
};
type AuditUser = { id: string; username?: string; global_name?: string };
type EventRow = {
  id: string; role_id: string; role_name: string; action: string;
  actor_discord_id: string | null; actor_username: string | null;
  reason: string; source: string; created_at: string;
};
function has(permissions: string[], permission: string) {
  return permissions.includes(permission) || permissions.includes(PERMISSIONS.MEMBERS_MANAGE);
}

export async function GET(_request: Request, context: Params) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.PANEL_ACCESS)
    || (!has(access.permissions, PERMISSIONS.MEMBERS_VIEW)
      && !has(access.permissions, PERMISSIONS.MEMBERS_ROLES_ASSIGN)
      && !has(access.permissions, PERMISSIONS.MEMBERS_ROLES_REMOVE))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const { discordId } = await context.params;
  if (!/^\d{15,22}$/.test(discordId)) return NextResponse.json({ error: "invalid_member_id" }, { status: 400 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const { data: stored, error: storedError } = await db.from("discord_member_directory").select("*").eq("discord_id", discordId).maybeSingle();
  if (storedError) return NextResponse.json({ error: storedError.message }, { status: 500 });
  if (!stored) return NextResponse.json({ error: "member_not_found" }, { status: 404 });

  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  let liveRoleIds: string[] = [];
  let liveStatus: "online" | "left" | "unavailable" = "unavailable";
  if (token && guildId) {
    try {
      const response = await discordApiFetch(
        `https://discord.com/api/v10/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(discordId)}`,
        { headers: { Authorization: `Bot ${token}` }, cache: "no-store", signal: AbortSignal.timeout(8000) },
      );
      if (response.status === 404) {
        liveStatus = "left";
        await markDiscordMembersDeparted(db, [discordId]);
      } else if (response.ok) {
        const payload = await response.json() as {
          user?: { username?: string; global_name?: string | null; avatar?: string | null };
          roles?: string[];
        };
        liveRoleIds = Array.isArray(payload.roles) ? payload.roles.filter((id): id is string => typeof id === "string") : [];
        liveStatus = "online";
        const username = payload.user?.username || stored.username;
        const avatar = payload.user?.avatar
          ? `https://cdn.discordapp.com/avatars/${discordId}/${payload.user.avatar}.png?size=96`
          : stored.avatar;
        await saveDiscordMemberSnapshot(db, {
          id: discordId, username, displayName: payload.user?.global_name || username,
          avatar, roleIds: liveRoleIds,
        });
      }
    } catch { liveStatus = "unavailable"; }
  }

  const [rolesResult, eventsResult, websiteLogsResult, websiteAccess] = await Promise.all([
    fetchDiscordRoles(),
    db.from("discord_member_role_events").select("*").eq("discord_id", discordId).order("created_at", { ascending: false }).limit(300),
    db.from("audit_logs").select("id,discord_id,username,action,details,created_at")
      .contains("details", { targetDiscordId: discordId }).order("created_at", { ascending: false }).limit(200),
    getUserAccess(discordId),
  ]);
  const discordRoles: DiscordRole[] = rolesResult.ok ? rolesResult.roles : [];
  const roleById = new Map(discordRoles.map((role) => [role.id, role]));
  const currentRoleIds = liveStatus === "online" ? liveRoleIds : liveStatus === "left" ? [] : ((stored.role_ids ?? []) as string[]);
  const currentRoles = currentRoleIds.map((id) => {
    const role = roleById.get(id);
    return { id, name: role?.name || id, color: role?.color || "#8aa0b8" };
  });

  // Import Discord's moderator and reason metadata while it is still available.
  if (token && guildId) {
    try {
      const response = await discordApiFetch(
        `https://discord.com/api/v10/guilds/${encodeURIComponent(guildId)}/audit-logs?limit=100`,
        { headers: { Authorization: `Bot ${token}` }, cache: "no-store", signal: AbortSignal.timeout(8000) },
      );
      if (response.ok) {
        const payload = await response.json() as { audit_log_entries?: AuditEntry[]; users?: AuditUser[] };
        const users = new Map((payload.users ?? []).map((user) => [user.id, user.username || user.global_name || user.id]));
        const imported: Array<Record<string, unknown>> = [];
        for (const entry of payload.audit_log_entries ?? []) {
          if (entry.action_type !== 25 || entry.target_id !== discordId) continue;
          for (const change of entry.changes ?? []) {
            if (change.key !== "$add" && change.key !== "$remove") continue;
            const values = Array.isArray(change.new_value) ? change.new_value as Array<{ id?: string; name?: string }> : [];
            for (const value of values) {
              if (!value.id) continue;
              imported.push({
                discord_id: discordId, role_id: value.id,
                role_name: value.name || roleById.get(value.id)?.name || value.id,
                action: change.key === "$add" ? "added" : "removed",
                actor_discord_id: entry.user_id || null,
                actor_username: entry.user_id ? users.get(entry.user_id) || entry.user_id : "Unknown moderator",
                reason: entry.reason || "No reason supplied in Discord audit log.",
                source: "discord_audit",
                external_id: `${entry.id}:${change.key}:${value.id}`,
              });
            }
          }
        }
        if (imported.length) await db.from("discord_member_role_events").upsert(imported, { onConflict: "external_id", ignoreDuplicates: true });
      }
    } catch { /* Saved history remains available if Discord audit logs are unavailable. */ }
  }

  const { data: historyRows, error: historyError } = await db.from("discord_member_role_events")
    .select("*").eq("discord_id", discordId).order("created_at", { ascending: false }).limit(300);
  if (historyError) return NextResponse.json({ error: historyError.message }, { status: 500 });
  const history = ((historyRows ?? []) as EventRow[]).map((event) => ({
    id: event.id, roleId: event.role_id,
    roleName: event.role_name || roleById.get(event.role_id)?.name || event.role_id,
    action: event.action, actorId: event.actor_discord_id,
    actorName: event.actor_username || event.actor_discord_id || (event.source === "discord_scan" ? "Directory sync" : "Unknown"),
    reason: event.reason, source: event.source, createdAt: event.created_at,
  }));
  const websiteHistory = ((websiteLogsResult.data ?? []) as Array<{
    id: string; discord_id: string | null; username: string | null; action: string;
    details: Record<string, unknown> | null; created_at: string;
  }>).filter((row) => row.action === "staff.member.role.assign" || row.action === "staff.member.role.remove")
    .map((row) => ({
      id: `website-${row.id}`, roleId: String(row.details?.roleId || ""),
      roleName: String(row.details?.roleName || "Phoenix staff role"),
      action: row.action.endsWith(".assign") ? "added" : "removed",
      actorId: row.discord_id, actorName: row.username || row.discord_id || "Unknown staff member",
      reason: String(row.details?.reason || "No reason recorded."),
      source: "phoenix_staff_panel", createdAt: row.created_at,
    }));
  const auditHistory = history.filter((event) => event.source === "discord_audit");
  const visibleHistory = history.filter((event) => {
    if (event.source !== "discord_scan") return true;
    return !auditHistory.some((audit) => audit.roleId === event.roleId
      && audit.action === event.action
      && Math.abs(new Date(audit.createdAt).getTime() - new Date(event.createdAt).getTime()) < 24 * 60 * 60 * 1000);
  });
  const mergedHistory = [...visibleHistory, ...websiteHistory].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return NextResponse.json({
    member: {
      discordId, username: stored.display_name || stored.username, handle: stored.username, avatar: stored.avatar,
      isInGuild: liveStatus === "online" ? true : liveStatus === "left" ? false : stored.is_in_guild,
      liveStatus, firstSeenAt: stored.first_seen_at, lastSeenAt: stored.last_seen_at,
      lastRoleSyncAt: stored.last_role_sync_at, isStaff: websiteAccess.isStaff,
      isProtected: discordId === "985444871722631199",
      websiteRoles: websiteAccess.roles.map((role) => ({ id: role.id, name: role.name, color: role.color })),
      currentRoles, history: mergedHistory,
      canRestore: has(access.permissions, PERMISSIONS.MEMBERS_ROLES_ASSIGN),
      canManageStaff: access.permissions.includes(PERMISSIONS.MEMBERS_STAFF_MANAGE),
      canManageSelf: access.permissions.includes(PERMISSIONS.MEMBERS_SELF_MANAGE),
      actorDiscordId: session.userId,
    },
  });
}

export async function PATCH(request: Request, context: Params) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.PANEL_ACCESS)
    || !has(access.permissions, PERMISSIONS.MEMBERS_ROLES_ASSIGN)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const { discordId } = await context.params;
  if (!/^\d{15,22}$/.test(discordId)) return NextResponse.json({ error: "invalid_member_id" }, { status: 400 });
  if (discordId === "985444871722631199") return NextResponse.json({ error: "protected_member" }, { status: 403 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const roleId = typeof body?.roleId === "string" ? body.roleId.trim() : "";
  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 500) : "";
  if (body?.action !== "restore_role" || !/^\d{15,22}$/.test(roleId) || reason.length < 3) {
    return NextResponse.json({ error: "invalid_request", message: "Choose a role and provide a reason of at least 3 characters." }, { status: 400 });
  }
  const selfTarget = discordId === session.userId;
  if (selfTarget && !access.permissions.includes(PERMISSIONS.MEMBERS_SELF_MANAGE)) {
    return NextResponse.json({ error: "self_management_forbidden" }, { status: 403 });
  }
  const targetAccess = await getUserAccess(discordId);
  if (!selfTarget && targetAccess.isStaff && !access.permissions.includes(PERMISSIONS.MEMBERS_STAFF_MANAGE)) {
    return NextResponse.json({ error: "staff_management_forbidden" }, { status: 403 });
  }

  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const [roles, stored, historyCheck, mappedRoles] = await Promise.all([
    fetchDiscordRoles(),
    db.from("discord_member_directory").select("role_ids").eq("discord_id", discordId).maybeSingle(),
    db.from("discord_member_role_events").select("id,action").eq("discord_id", discordId).eq("role_id", roleId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    listStaffRoles(db),
  ]);
  if (!roles.ok) return NextResponse.json({ error: roles.error }, { status: 502 });
  const role = roles.roles.find((item) => item.id === roleId);
  if (!role) return NextResponse.json({ error: "role_not_restorable" }, { status: 400 });
  if (!historyCheck.data || historyCheck.data.action !== "removed") return NextResponse.json({ error: "role_not_in_history" }, { status: 400 });
  const mappedRole = mappedRoles.find((item) => item.discord_role_id === roleId);
  if (mappedRole && !access.permissions.includes(PERMISSIONS.ROLES_MANAGE) && !access.permissions.includes("members.manage")
    && mappedRole.permissions.some((permission) => !access.permissions.includes(permission as (typeof PERMISSIONS)[keyof typeof PERMISSIONS]))) {
    return NextResponse.json({ error: "role_exceeds_actor_access" }, { status: 403 });
  }
  if ((stored.data?.role_ids as string[] | null)?.includes(roleId)) return NextResponse.json({ error: "role_already_present" }, { status: 409 });

  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!token || !guildId) return NextResponse.json({ error: "discord_not_configured" }, { status: 503 });
  const endpoint = `https://discord.com/api/v10/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(discordId)}/roles/${encodeURIComponent(roleId)}`;
  const response = await discordApiFetch(endpoint, {
    method: "PUT",
    headers: { Authorization: `Bot ${token}`, "X-Audit-Log-Reason": encodeURIComponent(reason) },
  });
  if (!response.ok) {
    const status = response.status === 404 ? 404 : response.status === 429 ? 429 : response.status === 403 ? 403 : 502;
    const error = response.status === 404 ? "member_not_in_guild" : response.status === 403 ? "discord_permission_denied" : response.status === 429 ? "discord_rate_limited" : "discord_role_restore_failed";
    return NextResponse.json({ error }, { status });
  }

  const { error: eventError } = await db.from("discord_member_role_events").insert({
    discord_id: discordId, role_id: role.id, role_name: role.name, action: "restored",
    actor_discord_id: session.userId, actor_username: session.username,
    reason, source: "staff_restore",
  });
  if (eventError) return NextResponse.json({ error: eventError.message }, { status: 500 });
  const previousRoleIds = (stored.data?.role_ids as string[] | null) ?? [];
  await db.from("discord_member_directory").update({
    role_ids: Array.from(new Set([...previousRoleIds, roleId])),
    last_role_sync_at: new Date().toISOString(),
    is_in_guild: true,
  }).eq("discord_id", discordId);
  await logEvent({
    discordId: session.userId, username: session.username, action: "staff.discord.role.restore",
    details: { targetDiscordId: discordId, roleId, roleName: role.name, reason },
    page: "/staff/members", userAgent: request.headers.get("user-agent") || "",
  });
  return NextResponse.json({ ok: true });
}
