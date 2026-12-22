import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { ALL_PERMISSIONS, PERMISSIONS, ROLE_ICONS } from "@/lib/staff/constants";
import { canDeleteRole, canRemoveAdminCapability } from "@/lib/staff/role-guards";
import { listEditableAdminPermissionsByRole, listStaffRoles } from "@/lib/staff/roles";
import { logEvent } from "@/lib/audit";

function cleanName(v: unknown) { return typeof v === "string" ? v.trim().slice(0, 40) : ""; }
function cleanColor(v: unknown) { return typeof v === "string" && /^#([0-9a-fA-F]{6})$/.test(v.trim()) ? v.trim() : "#8aa0b8"; }
function cleanIcon(v: unknown) { const s = typeof v === "string" ? v.trim() : "user"; return (ROLE_ICONS as readonly string[]).includes(s) ? s : "user"; }
function cleanDesc(v: unknown) { return typeof v === "string" ? v.trim().slice(0, 160) : ""; }
function cleanPerms(v: unknown) { return Array.isArray(v) ? v.filter((p): p is string => typeof p === "string" && (ALL_PERMISSIONS as string[]).includes(p)) : []; }

async function requireOwner(request: Request) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !isOwner(session.userId) || !access?.permissions.includes(PERMISSIONS.ROLES_MANAGE)) {
    return { ok: false as const, response: NextResponse.json({ error: "not_found" }, { status: 404 }) };
  }
  return { ok: true as const, session, userAgent: request.headers.get("user-agent") || "" };
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireOwner(req);
  if (!auth.ok) return auth.response;
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  const roles = await listStaffRoles(db);
  const role = roles.find((item) => item.id === id);
  if (!role) return NextResponse.json({ error: "not_found" }, { status: 404 });

  // Locked Owner cannot be edited, renamed, unlocked, or permission-changed.
  if (role.locked || role.name === "Owner") {
    return NextResponse.json({ error: "owner_locked" }, { status: 403 });
  }
  // User is a default role: it can be restyled but not renamed or deleted.
  if (role.name === "User" && typeof body.name === "string" && cleanName(body.name) !== "User") {
    return NextResponse.json({ error: "role_locked" }, { status: 403 });
  }

  const patch: Record<string, unknown> = {};
  if (typeof body.name === "string") patch.name = cleanName(body.name) || role.name;
  if (typeof body.color === "string") patch.color = cleanColor(body.color);
  if (typeof body.icon === "string") patch.icon = cleanIcon(body.icon);
  if (typeof body.description === "string") patch.description = cleanDesc(body.description);
  if (typeof body.is_active === "boolean") {
    if (role.name === "Owner" || role.name === "User" || role.locked) {
      return NextResponse.json({ error: "role_locked" }, { status: 403 });
    }
    if (!body.is_active) {
      const permissionsByRole = await listEditableAdminPermissionsByRole(db);
      permissionsByRole[id] = [];
      if (!canRemoveAdminCapability(role, permissionsByRole)) {
        return NextResponse.json({ error: "must_keep_one_admin_role" }, { status: 400 });
      }
    }
    patch.is_active = body.is_active;
  }

  if (Object.keys(patch).length) {
    const { error } = await db.from("staff_roles").update(patch).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (Array.isArray(body.permissions)) {
    const permissions = cleanPerms(body.permissions);
    const permissionsByRole = await listEditableAdminPermissionsByRole(db);
    permissionsByRole[id] = permissions;
    if (!canRemoveAdminCapability(role, permissionsByRole)) {
      return NextResponse.json({ error: "must_keep_one_admin_role" }, { status: 400 });
    }
    await db.from("staff_role_permissions").delete().eq("role_id", id);
    if (permissions.length) {
      await db.from("staff_role_permissions").insert(permissions.map((permission_key) => ({ role_id: id, permission_key })));
    }
  }

  await logEvent({ discordId: auth.session.userId, username: auth.session.username, action: "staff.role.update", details: { roleId: id, name: role.name, isActive: typeof body.is_active === "boolean" ? body.is_active : role.is_active }, page: "/staff/settings", userAgent: auth.userAgent });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireOwner(req);
  if (!auth.ok) return auth.response;
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const { id } = await ctx.params;

  const roles = await listStaffRoles(db);
  const role = roles.find((item) => item.id === id);
  if (!role) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!canDeleteRole(role)) return NextResponse.json({ error: "role_locked" }, { status: 403 });

  const permissionsByRole = await listEditableAdminPermissionsByRole(db);
  permissionsByRole[id] = [];
  if (!canRemoveAdminCapability(role, permissionsByRole)) {
    return NextResponse.json({ error: "must_keep_one_admin_role" }, { status: 400 });
  }

  if (role.discord_role_id) {
    const { error: exclusionError } = await db.from("discord_role_sync_exclusions").upsert({
      discord_role_id: role.discord_role_id, role_name: role.name, excluded_by: auth.session.userId,
    }, { onConflict: "discord_role_id" });
    if (exclusionError) return NextResponse.json({ error: exclusionError.message }, { status: 400 });
  }
  await db.from("staff_user_roles").delete().eq("role_id", id);
  await db.from("staff_role_permissions").delete().eq("role_id", id);
  const { error } = await db.from("staff_roles").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await logEvent({ discordId: auth.session.userId, username: auth.session.username, action: "staff.role.delete", details: { roleId: id, name: role.name }, page: "/staff/settings", userAgent: auth.userAgent });
  return NextResponse.json({ ok: true });
}
