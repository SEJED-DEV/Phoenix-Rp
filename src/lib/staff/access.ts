import { createAdminClient } from "@/lib/supabase/admin";
import { LOCKED_OWNER_DISCORD_ID, PERMISSIONS, type PermissionKey } from "./constants";

export type StaffRole = { id: string; name: string; color: string; icon: string; description: string; locked: boolean; is_system: boolean; permissions: PermissionKey[] };

type RoleNameRow = { id: string; name: string };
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

export async function upsertProfile(input: { discordId: string; username: string; avatar: string }) {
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
  if (input.discordId === LOCKED_OWNER_DISCORD_ID && ownerRoleId) {
    await db.from("staff_user_roles").upsert({ discord_id: input.discordId, role_id: ownerRoleId }, { onConflict: "discord_id,role_id" });
  }
  // ensure at least User role
  const { data: existing } = await db.from("staff_user_roles").select("role_id").eq("discord_id", input.discordId);
  if ((!existing || existing.length === 0) && userRoleId) {
    await db.from("staff_user_roles").insert({ discord_id: input.discordId, role_id: userRoleId });
  }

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
    const isOwner = discordId === LOCKED_OWNER_DISCORD_ID;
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
  const isLockedOwner = discordId === LOCKED_OWNER_DISCORD_ID;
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
  return discordId === LOCKED_OWNER_DISCORD_ID;
}

export function canSeeOwnerSettings(discordId: string | undefined | null, permissions: string[]) {
  return isOwner(discordId) && permissions.includes(PERMISSIONS.ROLES_MANAGE);
}

