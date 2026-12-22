import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { PERMISSIONS, LOCKED_OWNER_DISCORD_ID } from "@/lib/staff/constants";
import { listStaffRoles } from "@/lib/staff/roles";
import { logEvent } from "@/lib/audit";
import { fetchDiscordGuildMembersPage } from "@/lib/discord-roles";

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

export async function GET(request: Request) {
  const auth = await authorize();
  if (!auth.ok) return auth.response;
  const canView = has(auth.access.permissions, PERMISSIONS.MEMBERS_VIEW)
    || has(auth.access.permissions, PERMISSIONS.MEMBERS_ROLES_ASSIGN)
    || has(auth.access.permissions, PERMISSIONS.MEMBERS_ROLES_REMOVE);
  if (!canView) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const after = new URL(request.url).searchParams.get("after")?.trim() || null;
  if (after && !/^\d{15,22}$/.test(after)) {
    return NextResponse.json({ error: "invalid_cursor" }, { status: 400 });
  }

  const discordPage = await fetchDiscordGuildMembersPage(after);
  if (!discordPage.ok) {
    const status = discordPage.error === "members_intent_required" ? 403
      : discordPage.error === "discord_not_configured" ? 503
      : discordPage.error === "discord_rate_limited" ? 429
      : 502;
    const retryAfterMs = "retryAfterMs" in discordPage && typeof discordPage.retryAfterMs === "number"
      ? discordPage.retryAfterMs
      : undefined;
    return NextResponse.json(
      { error: discordPage.error, retryAfterMs },
      { status, headers: retryAfterMs !== undefined ? { "Retry-After": String(Math.ceil(retryAfterMs / 1000)) } : undefined }
    );
  }

  const memberIds = discordPage.members.map((member) => member.id);
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const [profilesRes, assignmentsRes, allRoles] = await Promise.all([
    memberIds.length
      ? db.from("profiles").select("discord_id,username,avatar,last_login_at").in("discord_id", memberIds)
      : Promise.resolve({ data: [], error: null }),
    memberIds.length
      ? db.from("staff_user_roles").select("discord_id,role_id").in("discord_id", memberIds)
      : Promise.resolve({ data: [], error: null }),
    listStaffRoles(db),
  ]);
  if (profilesRes.error || assignmentsRes.error) {
    return NextResponse.json({ error: profilesRes.error?.message || assignmentsRes.error?.message || "member_lookup_failed" }, { status: 400 });
  }

  const profiles = new Map(((profilesRes.data ?? []) as MemberRow[]).map((profile) => [profile.discord_id, profile]));
  const roles = allRoles.filter((role) => role.is_active && role.name !== "Owner" && role.name !== "User" && !role.locked);
  const roleById = new Map(allRoles.map((role) => [role.id, role]));
  const assignments = new Map<string, string[]>();
  for (const row of (assignmentsRes.data ?? []) as AssignmentRow[]) {
    const list = assignments.get(row.discord_id) ?? [];
    list.push(row.role_id);
    assignments.set(row.discord_id, list);
  }

  const members = discordPage.members.map((discordMember) => {
    const profile = profiles.get(discordMember.id);
    const roleIds = assignments.get(discordMember.id) ?? [];
    const memberRoles = roleIds.flatMap((id) => {
      const role = roleById.get(id);
      return role ? [role] : [];
    });
    return {
      discordId: discordMember.id,
      username: profile?.username || discordMember.displayName || discordMember.username,
      handle: discordMember.username,
      avatar: profile?.avatar || discordMember.avatar,
      lastLoginAt: profile?.last_login_at || null,
      roles: memberRoles.map((role) => ({ id: role.id, name: role.name, color: role.color, icon: role.icon })),
      isStaff: memberRoles.some((role) => role.is_active && role.permissions.includes(PERMISSIONS.PANEL_ACCESS)),
      isProtected: discordMember.id === LOCKED_OWNER_DISCORD_ID,
      isRegistered: !!profile,
    };
  });

  return NextResponse.json({
    members,
    nextAfter: discordPage.nextAfter,
    waitMs: discordPage.waitMs,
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
      { discord_id: discordId, role_id: roleId, assignment_source: "manual" },
      { onConflict: "discord_id,role_id" }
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
