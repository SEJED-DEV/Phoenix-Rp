import { createAdminClient } from "@/lib/supabase/admin";
import { getLockedOwnerDiscordId, PERMISSIONS, type PermissionKey } from "./constants";
import { discordApiFetch } from "@/lib/discord-roles";

export type StaffRole = { id: string; name: string; color: string; icon: string; description: string; locked: boolean; is_system: boolean; permissions: PermissionKey[] };

type RoleNameRow = { id: string; name: string };
async function syncDiscordRoleAssignments(db: NonNullable<ReturnType<typeof createAdminClient>>, discordId: string, accessToken?: string) {
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!guildId || !accessToken) return;
  try {
    const response = await discordApiFetch(`https://discord.com/api/v10/users/@me/guilds/${encodeURIComponent(guildId)}/member`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    // A failed lookup must never revoke previously synced access.
    if (!response.ok) return;
    const member = await response.json() as { roles?: unknown };
    const discordRoleIds = Array.isArray(member.roles)
      ? member.roles.filter((id): id is string => typeof id === "string")
      : [];
    const { data: mappings, error: mappingsError } = await db
      .from("staff_roles").select("id,discord_role_id").not("discord_role_id", "is", null);
    if (mappingsError) return;
    const discordRoleSet = new Set(discordRoleIds);
    const desiredRoleIds = new Set(
      ((mappings ?? []) as { id: string; discord_role_id: string | null }[])
        .filter((role) => !!role.discord_role_id && discordRoleSet.has(role.discord_role_id))
        .map((role) => role.id)
    );
    const { data: existing, error: existingError } = await db
      .from("staff_user_roles").select("role_id")
      .eq("discord_id", discordId).eq("assignment_source", "discord");
    if (existingError) return;
    const existingIds = new Set(((existing ?? []) as { role_id: string }[]).map((row) => row.role_id));
    const additions = [...desiredRoleIds]
      .filter((roleId) => !existingIds.has(roleId))
      .map((role_id) => ({ discord_id: discordId, role_id, assignment_source: "discord" }));
    if (additions.length) {
      const { error } = await db.from("staff_user_roles").upsert(additions, {
        onConflict: "discord_id,role_id", ignoreDuplicates: true,
      });
      if (error) return;
    }
    for (const roleId of existingIds) {
      if (desiredRoleIds.has(roleId)) continue;
      await db.from("staff_user_roles").delete()
        .eq("discord_id", discordId).eq("role_id", roleId).eq("assignment_source", "discord");
    }
  } catch {
    // Discord role sync is best-effort; login remains available during outages.
  }
}

type UserRoleJoinRow = {
  role_id: string;
  staff_roles: {
    id: string;
    name: string;
    color: string;
    icon: string | null;
    description: string;
    locked: boolean;
    is_system: boolean;
    is_active?: boolean;
    staff_role_permissions: { permission_key: string }[] | null;
  } | null;
};

export async function upsertProfile(input: { discordId: string; username: string; avatar: string; accessToken?: string }) {
  const db = createAdminClient();
  if (!db) return { ok: false as const, reason: "no_db" as const };
  const now = new Date().toISOString();
  const { error } = await db.from("profiles").upsert({
    discord_id: input.discordId,
    username: input.username,
    avatar: input.avatar,
    last_login_at: now,
  }, { onConflict: "discord_id" });
  if (error) return { ok: false as const, reason: error.message };

  // ensure default User role exists assignment (and Owner locked assignment)
  const { data: roles } = await db.from("staff_roles").select("id,name");
  const roleByName = new Map(((roles ?? []) as RoleNameRow[]).map((r) => [r.name, r.id]));
  const userRoleId = roleByName.get("User");
  const ownerRoleId = roleByName.get("Owner");

  // lock owner
  if (Boolean(getLockedOwnerDiscordId()) && input.discordId === getLockedOwnerDiscordId() && ownerRoleId) {
    await db.from("staff_user_roles").upsert({ discord_id: input.discordId, role_id: ownerRoleId }, { onConflict: "discord_id,role_id" });
  }
  // ensure at least User role
  const { data: existing } = await db.from("staff_user_roles").select("role_id").eq("discord_id", input.discordId);
  const hasDefaultRole = (existing ?? []).some((row) => (row as { role_id: string }).role_id === userRoleId);
  if (userRoleId && !hasDefaultRole) {
    await db.from("staff_user_roles").upsert(
      { discord_id: input.discordId, role_id: userRoleId, assignment_source: "manual" },
      { onConflict: "discord_id,role_id", ignoreDuplicates: true },
    );
  }

  // Imported Discord roles are synchronized on login; manual assignments remain separate.
  await syncDiscordRoleAssignments(db, input.discordId, input.accessToken);

  // welcome notification once
  const { data: welcome } = await db.from("notifications").select("id").eq("discord_id", input.discordId).eq("kind", "welcome").limit(1).maybeSingle();
  if (!welcome) {
    await db.from("notifications").insert({
      discord_id: input.discordId,
      title: "Welcome to Phoenix RP",
      body: "Your account is connected. You can manage notifications and your profile from here.",
      link: "/profile",
      kind: "welcome",
    });
  }

  return { ok: true as const };
}

export async function getUserAccess(discordId: string) {
  const db = createAdminClient();
  if (!db) {
    // fallback: locked owner env-only bootstrap
    const isOwner = Boolean(getLockedOwnerDiscordId()) && discordId === getLockedOwnerDiscordId();
    return {
      roles: isOwner ? [{ id: "owner", name: "Owner", color: "#d86a4a", icon: "crown", description: "", locked: true, is_system: true, permissions: Object.values(PERMISSIONS) }] : [],
      permissions: isOwner ? Object.values(PERMISSIONS) : [],
      isStaff: isOwner,
    };
  }
  let roleRows: unknown[] | null = null;
  const q = "role_id, staff_roles(id,name,color,icon,description,locked,is_system,is_active,staff_role_permissions(permission_key))";
  const qFallback = "role_id, staff_roles(id,name,color,description,locked,is_system,is_active,staff_role_permissions(permission_key))";
  const res = await db.from("staff_user_roles").select(q).eq("discord_id", discordId);
  if (res.error) {
    const res2 = await db.from("staff_user_roles").select(qFallback).eq("discord_id", discordId);
    roleRows = (res2.data ?? null) as unknown[] | null;
  } else {
    roleRows = (res.data ?? null) as unknown[] | null;
  }

  const roles: StaffRole[] = ((roleRows ?? []) as unknown as UserRoleJoinRow[]).map((row) => {
    const r = row.staff_roles;
    const perms = (r?.staff_role_permissions ?? []).map((p) => p.permission_key).filter((p): p is PermissionKey => (Object.values(PERMISSIONS) as string[]).includes(p));
    return { id: r?.id || row.role_id, name: r?.name || "Role", color: r?.color || "#8aa0b8", icon: r?.icon || (r?.name === 'Owner' ? 'crown' : r?.name === 'Admin' ? 'shield' : 'user'), description: r?.description || "", locked: !!r?.locked, is_system: !!r?.is_system, permissions: r?.is_active === false ? [] : perms };
  });
  // locked owner always has all permissions
  const ownerId = getLockedOwnerDiscordId();
  const isLockedOwner = Boolean(ownerId) && discordId === ownerId;
  const permissions = Array.from(new Set(roles.flatMap((r) => r.permissions)));
  const allPerms = Object.values(PERMISSIONS) as PermissionKey[];
  const finalPerms = isLockedOwner ? allPerms : permissions;
  const isStaff = finalPerms.includes(PERMISSIONS.PANEL_ACCESS);
  // ensure owner role present in response
  if (isLockedOwner && !roles.some(r => r.name === 'Owner')) {
    roles.unshift({ id: 'owner-locked', name: 'Owner', color: '#d86a4a', icon: 'crown', description: 'Locked owner', locked: true, is_system: true, permissions: allPerms });
  }
  return { roles, permissions: finalPerms, isStaff };
}

export async function requireStaffPermission(discordId: string | undefined, permission: PermissionKey) {
  if (!discordId) return { ok: false as const, status: 401 as const };
  const access = await getUserAccess(discordId);
  if (!access.permissions.includes(permission)) return { ok: false as const, status: 403 as const, access };
  return { ok: true as const, access };
}

export function isOwner(discordId: string | undefined | null) {
  return Boolean(getLockedOwnerDiscordId()) && discordId === getLockedOwnerDiscordId();
}

export function canSeeOwnerSettings(discordId: string | undefined | null, permissions: string[]) {
  return isOwner(discordId) && permissions.includes(PERMISSIONS.ROLES_MANAGE);
}

