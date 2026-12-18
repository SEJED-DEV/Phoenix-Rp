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

export async function GET() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.ROLES_MANAGE)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const q1 = "id,name,color,icon,description,locked,is_system,staff_role_permissions(permission_key)";
  const q2 = "id,name,color,description,locked,is_system,staff_role_permissions(permission_key)";
  const r = await db.from("staff_roles").select(q1).order("name");
  const data = r.error ? (await db.from("staff_roles").select(q2).order("name")).data : r.data;
  type Row = { id: string; name: string; color: string; icon?: string | null; description?: string | null; locked: boolean; is_system: boolean; staff_role_permissions?: { permission_key: string }[] | null };
  const roles = ((data ?? []) as unknown as Row[]).map((x) => ({
    id: x.id, name: x.name, color: x.color, icon: x.icon ?? (x.name === "Owner" ? "crown" : x.name === "Admin" ? "shield" : "user"), description: x.description || "", locked: !!x.locked, is_system: !!x.is_system,
    permissions: (x.staff_role_permissions ?? []).map((p) => p.permission_key),
  }));
  return NextResponse.json({ roles });
}

export async function POST(req: Request) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.ROLES_MANAGE)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = cleanName(body.name);
  if (!name) return NextResponse.json({ error: "name_required" }, { status: 400 });
  const color = cleanColor(body.color);
  const icon = cleanIcon(body.icon);
  const description = cleanDesc(body.description);
  const permissions = cleanPerms(body.permissions);
  const { data, error } = await db.from("staff_roles").insert({ name, color, icon, description, is_system: false, locked: false }).select("id,name").single();
  if (error || !data) return NextResponse.json({ error: error?.message || "create_failed" }, { status: 400 });
  if (permissions.length) {
    await db.from("staff_role_permissions").insert(permissions.map((permission_key) => ({ role_id: data.id, permission_key })));
  }
  await logEvent({ discordId: session.userId, username: session.username, action: "staff.role.create", details: { roleId: data.id, name }, page: "/staff/roles", userAgent: req.headers.get("user-agent") || "" });
  return NextResponse.json({ ok: true, id: data.id });
}
