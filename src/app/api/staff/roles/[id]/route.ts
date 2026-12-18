import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { ALL_PERMISSIONS, PERMISSIONS, ROLE_ICONS } from "@/lib/staff/constants";
import { logEvent } from "@/lib/audit";

function cleanName(v: unknown) { return typeof v === "string" ? v.trim().slice(0, 40) : ""; }
function cleanColor(v: unknown) { return typeof v === "string" && /^#([0-9a-fA-F]{6})$/.test(v.trim()) ? v.trim() : "#8aa0b8"; }
function cleanIcon(v: unknown) { const s = typeof v === "string" ? v.trim() : "user"; return (ROLE_ICONS as readonly string[]).includes(s) ? s : "user"; }
function cleanDesc(v: unknown) { return typeof v === "string" ? v.trim().slice(0, 160) : ""; }
function cleanPerms(v: unknown) { return Array.isArray(v) ? v.filter((p): p is string => typeof p === "string" && (ALL_PERMISSIONS as string[]).includes(p)) : []; }

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.ROLES_MANAGE)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  const { data: role } = await db.from("staff_roles").select("id,name,locked,is_system").eq("id", id).maybeSingle();
  if (!role) return NextResponse.json({ error: "not_found" }, { status: 404 });

  // Locked role (Owner) cannot be edited/renamed/unlocked/permission-changed.
  if (role.locked || role.name === "Owner") {
    return NextResponse.json({ error: "owner_locked" }, { status: 403 });
  }

  const patch: Record<string, unknown> = {};
  if (typeof body.name === "string") patch.name = cleanName(body.name) || role.name;
  if (typeof body.color === "string") patch.color = cleanColor(body.color);
  if (typeof body.icon === "string") patch.icon = cleanIcon(body.icon);
  if (typeof body.description === "string") patch.description = cleanDesc(body.description);

  if (Object.keys(patch).length) {
    const { error } = await db.from("staff_roles").update(patch).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (Array.isArray(body.permissions)) {
    const perms = cleanPerms(body.permissions);
    await db.from("staff_role_permissions").delete().eq("role_id", id);
    if (perms.length) await db.from("staff_role_permissions").insert(perms.map((permission_key) => ({ role_id: id, permission_key })));
  }

  await logEvent({ discordId: session.userId, username: session.username, action: "staff.role.update", details: { roleId: id, name: role.name }, page: "/staff/roles", userAgent: req.headers.get("user-agent") || "" });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.ROLES_MANAGE)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const { id } = await ctx.params;
  const { data: role } = await db.from("staff_roles").select("id,name,locked,is_system").eq("id", id).maybeSingle();
  if (!role) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (role.locked || role.is_system || role.name === "Owner") return NextResponse.json({ error: "role_locked" }, { status: 403 });
  await db.from("staff_user_roles").delete().eq("role_id", id);
  await db.from("staff_role_permissions").delete().eq("role_id", id);
  const { error } = await db.from("staff_roles").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await logEvent({ discordId: session.userId, username: session.username, action: "staff.role.delete", details: { roleId: id, name: role.name }, page: "/staff/roles", userAgent: req.headers.get("user-agent") || "" });
  return NextResponse.json({ ok: true });
}
