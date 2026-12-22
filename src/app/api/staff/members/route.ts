import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { PERMISSIONS, LOCKED_OWNER_DISCORD_ID } from "@/lib/staff/constants";
import { listStaffRoles } from "@/lib/staff/roles";
import { logEvent } from "@/lib/audit";

type MemberRow = { discord_id: string; username: string; avatar: string | null; last_login_at: string | null };
type AssignmentRow = { discord_id: string; role_id: string };

function has(permissions: string[], permission: string) {
  return permissions.includes(permission) || permissions.includes(PERMISSIONS.MEMBERS_MANAGE);
}

async function authorize() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.PANEL_ACCESS)) {
    return { ok: false as const, response: NextResponse.json({ error: "not_found" }, { status: 404 }) };
  }
  return { ok: true as const, session, access };
}

export async function GET() {
  const auth = await authorize();
  if (!auth.ok) return auth.response;
  const canView = has(auth.access.permissions, PERMISSIONS.MEMBERS_VIEW)
    || has(auth.access.permissions, PERMISSIONS.MEMBERS_ROLES_ASSIGN)
    || has(auth.access.permissions, PERMISSIONS.MEMBERS_ROLES_REMOVE);
  if (!canView) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const [profilesRes, assignmentsRes, allRoles] = await Promise.all([
    db.from("profiles").select("discord_id,username,avatar,last_login_at").order("username").limit(500),
    db.from("staff_user_roles").select("discord_id,role_id"),
    listStaffRoles(db),
  ]);
  if (profilesRes.error || assignmentsRes.error) {
    return NextResponse.json({ error: profilesRes.error?.message || assignmentsRes.error?.message || "member_lookup_failed" }, { status: 400 });
  }

  const roles = allRoles.filter((role) => role.is_active && role.name !== "Owner" && role.name !== "User" && !role.locked);
  const roleById = new Map(allRoles.map((role) => [role.id, role]));
  const assignments = new Map<string, string[]>();
  for (const row of (assignmentsRes.data ?? []) as AssignmentRow[]) {
    const list = assignments.get(row.discord_id) ?? [];
    list.push(row.role_id);
    assignments.set(row.discord_id, list);
  }

  const members = ((profilesRes.data ?? []) as MemberRow[])
    .filter((member) => member.discord_id !== LOCKED_OWNER_DISCORD_ID)
    .map((member) => {
      const roleIds = assignments.get(member.discord_id) ?? [];
      const memberRoles = roleIds.flatMap((id) => { const role = roleById.get(id); return role ? [role] : []; });
      return {
        discordId: member.discord_id,
        username: member.username,
        avatar: member.avatar || "",
        lastLoginAt: member.last_login_at,
        roles: memberRoles.map((role) => ({ id: role.id, name: role.name, color: role.color, icon: role.icon })),
        isStaff: memberRoles.some((role) => role.is_active && role.permissions.includes(PERMISSIONS.PANEL_ACCESS)),
      };
    });

  return NextResponse.json({
    members,
    roles: roles.map((role) => ({ id: role.id, name: role.name, color: role.color, permissions: role.permissions })),
    capabilities: {
      view: canView,
      assign: has(auth.access.permissions, PERMISSIONS.MEMBERS_ROLES_ASSIGN),
      remove: has(auth.access.permissions, PERMISSIONS.MEMBERS_ROLES_REMOVE),
      manageStaff: auth.access.permissions.includes(PERMISSIONS.MEMBERS_STAFF_MANAGE),
      manageSelf: auth.access.permissions.includes(PERMISSIONS.MEMBERS_SELF_MANAGE),
      legacy: auth.access.permissions.includes(PERMISSIONS.MEMBERS_MANAGE),
      actorDiscordId: auth.session.userId,
    },
  });
}

export async function PATCH(request: Request) {
  const auth = await authorize();
  if (!auth.ok) return auth.response;
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const discordId = typeof body?.discordId === "string" ? body.discordId.trim() : "";
  const roleId = typeof body?.roleId === "string" ? body.roleId.trim() : "";
  const action = body?.action === "assign" || body?.action === "remove" ? body.action : null;
  if (!discordId || !roleId || !action) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  if (discordId === LOCKED_OWNER_DISCORD_ID) return NextResponse.json({ error: "protected_member" }, { status: 403 });

  const required = action === "assign" ? PERMISSIONS.MEMBERS_ROLES_ASSIGN : PERMISSIONS.MEMBERS_ROLES_REMOVE;
  if (!has(auth.access.permissions, required)) return NextResponse.json({ error: "permission_required", permission: required }, { status: 403 });

  const selfTarget = discordId === auth.session.userId;
  if (selfTarget && !auth.access.permissions.includes(PERMISSIONS.MEMBERS_SELF_MANAGE)) {
    return NextResponse.json({ error: "self_management_forbidden" }, { status: 403 });
  }

  const [{ data: profile }, targetAccess, roles] = await Promise.all([
    db.from("profiles").select("discord_id,username").eq("discord_id", discordId).maybeSingle(),
    getUserAccess(discordId),
    listStaffRoles(db),
  ]);
  if (!profile) return NextResponse.json({ error: "member_not_found" }, { status: 404 });
  if (!selfTarget && targetAccess.isStaff && !auth.access.permissions.includes(PERMISSIONS.MEMBERS_STAFF_MANAGE)) {
    return NextResponse.json({ error: "staff_management_forbidden" }, { status: 403 });
  }

  const role = roles.find((item) => item.id === roleId);
  if (!role || !role.is_active || role.name === "Owner" || role.name === "User" || role.locked) {
    return NextResponse.json({ error: "role_not_assignable" }, { status: 400 });
  }
  if (action === "assign" && !isOwner(auth.session.userId)
    && role.permissions.some((permission) => !auth.access.permissions.includes(permission as (typeof PERMISSIONS)[keyof typeof PERMISSIONS]))) {
    return NextResponse.json({ error: "role_exceeds_actor_access" }, { status: 403 });
  }

  if (action === "assign") {
    const { error } = await db.from("staff_user_roles").upsert(
      { discord_id: discordId, role_id: roleId },
      { onConflict: "discord_id,role_id", ignoreDuplicates: true }
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else {
    const { error } = await db.from("staff_user_roles").delete().eq("discord_id", discordId).eq("role_id", roleId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  try {
    await logEvent({
      discordId: auth.session.userId,
      username: auth.session.username,
      action: action === "assign" ? "staff.member.role.assign" : "staff.member.role.remove",
      details: { targetDiscordId: discordId, targetUsername: profile.username, roleId, roleName: role.name, selfTarget },
      page: "/staff/members",
      userAgent: request.headers.get("user-agent") || "",
    });
  } catch { /* a confirmed role mutation must not be reported as failed because audit logging failed */ }

  return NextResponse.json({ ok: true });
}
