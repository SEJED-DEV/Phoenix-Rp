import { NextResponse } from "next/server";
import { redactDiagnosticText } from "@/lib/errors/sanitize";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { PERMISSIONS, getLockedOwnerDiscordId } from "@/lib/staff/constants";
import { listStaffRoles } from "@/lib/staff/roles";
import { logEvent } from "@/lib/audit";
import { discordApiFetch, fetchDiscordGuildMembersPage } from "@/lib/discord-roles";
import { acquireGlobalDiscordRoleSync, finalizeDiscordMemberDirectoryScan, importAllDiscordRoles, releaseGlobalDiscordRoleSync, renewGlobalDiscordRoleSync, syncDiscordMemberPage } from "@/lib/discord-role-sync";

type DirectoryRow = {
  discord_id: string; username: string; display_name: string; avatar: string;
  is_in_guild: boolean; first_seen_at: string; last_seen_at: string; last_role_sync_at: string;
};
type AssignmentRow = { discord_id: string; role_id: string };
function has(permissions: string[], permission: string) {
  return permissions.includes(permission) || permissions.includes(PERMISSIONS.MEMBERS_MANAGE);
}
type SyncAction = "scan_start" | "scan_page" | "scan_complete";

async function captureSyncFailure(
  db: NonNullable<ReturnType<typeof createAdminClient>>,
  actor: { userId: string; username: string },
  action: SyncAction,
  scanId: string,
  error: unknown,
) {
  const failure = error instanceof Error ? error : new Error(String(error ?? "Unknown sync failure"));
  const cause = failure.cause && typeof failure.cause === "object" ? failure.cause as Record<string, unknown> : null;
  const nestedCause = cause?.cause && typeof cause.cause === "object" ? cause.cause as Record<string, unknown> : null;
  const networkCause = nestedCause ?? cause;
  const stageMatch = failure.message.match(/^(discord_fetch|directory_page_transaction|directory_snapshot_save|directory_read|directory_upsert|role_events_insert|role_assignments_sync|role_mapping_read|role_assignments_read|role_assignments_delete|role_assignments_upsert):?/);
  const stage = stageMatch?.[1] ?? null;
  const network = networkCause ? {
    name: typeof cause?.name === "string" ? redactDiagnosticText(cause.name, 80) : null,
    message: typeof networkCause.message === "string" ? redactDiagnosticText(networkCause.message, 240) : null,
    causeName: typeof networkCause.name === "string" ? redactDiagnosticText(networkCause.name, 80)
      : typeof cause?.causeName === "string" ? redactDiagnosticText(cause.causeName, 80) : null,
    code: typeof networkCause.code === "string" ? redactDiagnosticText(networkCause.code, 80)
      : typeof cause?.code === "string" ? redactDiagnosticText(cause.code, 80) : null,
    syscall: typeof networkCause.syscall === "string" ? redactDiagnosticText(networkCause.syscall, 80)
      : typeof cause?.syscall === "string" ? redactDiagnosticText(cause.syscall, 80) : null,
  } : null;
  const detail = redactDiagnosticText(failure.message, 3000);
  const stack = redactDiagnosticText(failure.stack ?? "", 10000);
  const incidentId = crypto.randomUUID();
  const scanKey = scanId.replace(/-/g, "").slice(0, 12);
  console.error("[Phoenix RP] Discord member directory sync failed", { incidentId, action, stage, message: detail, network, stack });
  try {
    const { error: insertError } = await db.from("error_incidents").insert({
      fingerprint: `discord-member-sync:${action}:${detail.slice(0, 180)}`,
      source: "api.server",
      severity: "error",
      message: `Discord member directory ${action} failed: ${detail}`,
      stack,
      route: "/staff/members",
      actor_discord_id: actor.userId,
      actor_username: actor.username,
      environment: process.env.NODE_ENV || "unknown",
      metadata: { endpoint: "/api/staff/members", method: "POST", action, scanKey, incidentId, ...(stage ? { stage } : {}), ...(network ? { network } : {}) },
      first_seen_at: new Date().toISOString(),
      last_seen_at: new Date().toISOString(),
    });
    if (insertError) console.error("[Phoenix RP] Could not persist Discord sync incident", insertError);
  } catch (loggingError) {
    console.error("[Phoenix RP] Could not persist Discord sync incident", loggingError);
  }
  return incidentId;
}

async function resolveSyncFailures(
  db: NonNullable<ReturnType<typeof createAdminClient>>,
  action: SyncAction,
  scanId: string,
  actorUserId: string,
) {
  try {
    const scanKey = scanId.replace(/-/g, "").slice(0, 12);
    const match = { endpoint: "/api/staff/members", method: "POST", action, ...(action === "scan_start" ? {} : { scanKey }) };
    const { error } = await db.from("error_incidents")
      .update({ resolved_at: new Date().toISOString() })
      .eq("source", "api.server")
      .eq("route", "/staff/members")
      .eq("actor_discord_id", actorUserId)
      .contains("metadata", match)
      .is("resolved_at", null);
    if (error) console.error("[Phoenix RP] Could not resolve recovered Discord sync incidents", error);
  } catch (error) {
    console.error("[Phoenix RP] Could not resolve recovered Discord sync incidents", error);
  }
}


async function captureRoleSyncFailure(
  db: NonNullable<ReturnType<typeof createAdminClient>>,
  actor: { userId: string; username: string },
  details: { action: "assign" | "remove"; discordId: string; roleId: string; roleName: string; status: number; error: string; discordCode?: number | null; discordMessage?: string | null; exception?: unknown },
) {
  const incidentId = crypto.randomUUID();
  const exception = details.exception instanceof Error ? details.exception : null;
  const diagnostic = {
    incidentId,
    action: details.action,
    targetDiscordId: details.discordId,
    roleId: details.roleId,
    roleName: redactDiagnosticText(details.roleName, 120),
    httpStatus: details.status,
    error: details.error,
    discordCode: details.discordCode ?? null,
    discordMessage: redactDiagnosticText(details.discordMessage ?? "", 500),
    exceptionName: exception?.name ?? null,
    exceptionMessage: redactDiagnosticText(exception?.message ?? "", 500),
    cause: exception?.cause && typeof exception.cause === "object" ? {
      name: redactDiagnosticText(String((exception.cause as { name?: unknown }).name ?? ""), 80),
      code: redactDiagnosticText(String((exception.cause as { code?: unknown }).code ?? ""), 80),
      message: redactDiagnosticText(String((exception.cause as { message?: unknown }).message ?? ""), 300),
    } : null,
  };
  console.error("[Phoenix RP] Discord role update failed", diagnostic);
  try {
    const now = new Date().toISOString();
    const { error } = await db.from("error_incidents").insert({
      fingerprint: `discord-role-update:${details.action}:${details.status}:${details.error}:${details.discordCode ?? "none"}`,
      source: "api.server",
      severity: "error",
      message: `Discord role ${details.action} failed: ${details.error} (HTTP ${details.status})`,
      stack: exception ? redactDiagnosticText(exception.stack ?? "", 10000) : "",
      route: "/staff/members",
      actor_discord_id: actor.userId,
      actor_username: actor.username,
      environment: process.env.NODE_ENV || "unknown",
      metadata: { endpoint: "/api/staff/members", method: "PATCH", ...diagnostic },
      first_seen_at: now,
      last_seen_at: now,
    });
    if (error) console.error("[Phoenix RP] Could not persist Discord role incident", error);
  } catch (loggingError) {
    console.error("[Phoenix RP] Could not persist Discord role incident", loggingError);
  }
  return incidentId;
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
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const url = new URL(request.url);
  const rawQuery = (url.searchParams.get("q") || "").trim().slice(0, 80);
  const safeQuery = rawQuery.replace(/[^\p{L}\p{N} _.-]/gu, " ").replace(/\s+/g, " ").trim();
  let directoryQuery = db.from("discord_member_directory")
    .select("discord_id,username,display_name,avatar,is_in_guild,first_seen_at,last_seen_at,last_role_sync_at")
    .order("is_in_guild", { ascending: false }).order("username").limit(500);
  if (safeQuery) {
    const clauses = [`username.ilike.%${safeQuery}%`, `display_name.ilike.%${safeQuery}%`];
    if (/^\d{15,22}$/.test(rawQuery)) clauses.push(`discord_id.eq.${rawQuery}`);
    directoryQuery = directoryQuery.or(clauses.join(","));
  }
  const { data: directory, error } = await directoryQuery;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const members = (directory ?? []) as DirectoryRow[];
  const ids = members.map((member) => member.discord_id);
  const [assignmentsRes, allRoles] = await Promise.all([
    ids.length ? db.from("staff_user_roles").select("discord_id,role_id").in("discord_id", ids) : Promise.resolve({ data: [], error: null }),
    listStaffRoles(db),
  ]);
  if (assignmentsRes.error) return NextResponse.json({ error: assignmentsRes.error.message }, { status: 500 });
  const roleById = new Map(allRoles.map((role) => [role.id, role]));
  const assignments = new Map<string, string[]>();
  for (const row of (assignmentsRes.data ?? []) as AssignmentRow[]) {
    const list = assignments.get(row.discord_id) ?? [];
    list.push(row.role_id);
    assignments.set(row.discord_id, list);
  }
  return NextResponse.json({
    members: members.map((member) => {
      const memberRoles = (assignments.get(member.discord_id) ?? []).flatMap((id) => {
        const role = roleById.get(id);
        return role ? [role] : [];
      });
      return {
        discordId: member.discord_id, username: member.display_name || member.username,
        handle: member.username, avatar: member.avatar, isInGuild: member.is_in_guild,
        firstSeenAt: member.first_seen_at, lastSeenAt: member.last_seen_at, lastRoleSyncAt: member.last_role_sync_at,
        roles: memberRoles.map((role) => ({ id: role.id, name: role.name, color: role.color, icon: role.icon })),
        isStaff: memberRoles.some((role) => role.is_active && role.permissions.includes(PERMISSIONS.PANEL_ACCESS)),
        isProtected: member.discord_id === getLockedOwnerDiscordId(),
      };
    }),
    total: members.length,
    roles: allRoles.filter((role) => role.is_active && role.name !== "Owner" && role.name !== "User" && !role.locked)
      .map((role) => ({ id: role.id, name: role.name, color: role.color, permissions: role.permissions })),
    capabilities: {
      view: canView, assign: has(auth.access.permissions, PERMISSIONS.MEMBERS_ROLES_ASSIGN),
      remove: has(auth.access.permissions, PERMISSIONS.MEMBERS_ROLES_REMOVE),
      manageStaff: auth.access.permissions.includes(PERMISSIONS.MEMBERS_STAFF_MANAGE),
      manageSelf: auth.access.permissions.includes(PERMISSIONS.MEMBERS_SELF_MANAGE),
      actorDiscordId: auth.session.userId,
    },
  });
}

export async function POST(request: Request) {
  const auth = await authorize();
  if (!auth.ok) return auth.response;
  if (!has(auth.access.permissions, PERMISSIONS.MEMBERS_VIEW)
    && !has(auth.access.permissions, PERMISSIONS.MEMBERS_ROLES_ASSIGN)
    && !has(auth.access.permissions, PERMISSIONS.MEMBERS_ROLES_REMOVE)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const action = body?.action;
  const scanId = typeof body?.scanId === "string" ? body.scanId : "";
  if (!/^[0-9a-f-]{36}$/i.test(scanId)) return NextResponse.json({ error: "invalid_scan_id" }, { status: 400 });

  if (action === "scan_start") {
    let lease: Awaited<ReturnType<typeof acquireGlobalDiscordRoleSync>>;
    try {
      lease = await acquireGlobalDiscordRoleSync(db, scanId, auth.session.userId, true);
    } catch (error) {
      const incidentId = await captureSyncFailure(db, { userId: auth.session.userId, username: auth.session.username }, "scan_start", scanId, error);
      return NextResponse.json({ error: "sync_failed", incidentId }, { status: 500 });
    }
    if (!lease.acquired) {
      return NextResponse.json({
        error: "discord_sync_busy", reason: lease.reason,
        lastCompletedAt: lease.last_completed_at, lockedUntil: lease.locked_until,
      }, { status: 409 });
    }
    try {
      if (isOwner(auth.session.userId) && auth.access.permissions.includes(PERMISSIONS.ROLES_MANAGE)) {
        await importAllDiscordRoles(db);
      }
      const { error } = await db.from("discord_member_scans").insert({
        id: scanId, started_by: auth.session.userId, status: "running", lock_token: scanId,
      });
      if (error) throw new Error(error.message);
    } catch (error) {
      const incidentId = await captureSyncFailure(db, { userId: auth.session.userId, username: auth.session.username }, "scan_start", scanId, error);
      await releaseGlobalDiscordRoleSync(db, scanId, false, "scan_start_failed").catch((releaseError) => console.error("[Phoenix RP] Could not release failed scan lease", releaseError));
      return NextResponse.json({ error: "sync_failed", incidentId }, { status: 500 });
    }
    await resolveSyncFailures(db, "scan_start", scanId, auth.session.userId);
    return NextResponse.json({ ok: true });
  }

  const { data: scan, error: scanError } = await db.from("discord_member_scans")
    .select("id").eq("id", scanId).eq("started_by", auth.session.userId).eq("status", "running").maybeSingle();
  if (scanError) {
    if (action === "scan_page" || action === "scan_complete") {
      const incidentId = await captureSyncFailure(db, { userId: auth.session.userId, username: auth.session.username }, action, scanId, scanError);
      return NextResponse.json({ error: "sync_failed", incidentId }, { status: 500 });
    }
    return NextResponse.json({ error: "sync_unavailable" }, { status: 500 });
  }
  if (!scan) return NextResponse.json({ error: "scan_not_found" }, { status: 404 });

  if (action === "scan_page") {
    try { await renewGlobalDiscordRoleSync(db, scanId); }
    catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "sync_lock_expired" }, { status: 409 }); }
    const after = typeof body?.after === "string" && body.after ? body.after : null;
    if (after && !/^\d{15,22}$/.test(after)) return NextResponse.json({ error: "invalid_cursor" }, { status: 400 });
    const page = await fetchDiscordGuildMembersPage(after);
    if (!page.ok) {
      const incidentError = new Error(`discord_fetch: ${page.error}`, "diagnostic" in page ? { cause: page.diagnostic } : undefined);
      const incidentId = await captureSyncFailure(db, { userId: auth.session.userId, username: auth.session.username }, "scan_page", scanId, incidentError);
      const status = page.error === "members_intent_required" ? 403 : page.error === "discord_not_configured" ? 503
        : page.error === "discord_rate_limited" ? 429 : 502;
      const retryAfterMs = "retryAfterMs" in page && typeof page.retryAfterMs === "number" ? page.retryAfterMs : undefined;
      return NextResponse.json({ error: page.error, incidentId, retryAfterMs }, {
        status, headers: retryAfterMs !== undefined ? { "Retry-After": String(Math.ceil(retryAfterMs / 1000)) } : undefined,
      });
    }
    try {
      await syncDiscordMemberPage(db, page.members, scanId);
    } catch (error) {
      const incidentId = await captureSyncFailure(db, { userId: auth.session.userId, username: auth.session.username }, "scan_page", scanId, error);
      return NextResponse.json({ error: "sync_failed", incidentId }, { status: 500 });
    }
    await resolveSyncFailures(db, "scan_page", scanId, auth.session.userId);
    return NextResponse.json({ count: page.members.length, nextAfter: page.nextAfter, waitMs: page.waitMs });
  }

  if (action === "scan_complete") {
    try { await finalizeDiscordMemberDirectoryScan(db, scanId); }
    catch (error) { const incidentId = await captureSyncFailure(db, { userId: auth.session.userId, username: auth.session.username }, "scan_complete", scanId, error); return NextResponse.json({ error: "sync_failed", incidentId }, { status: 500 }); }
    const { error: finishError } = await db.from("discord_member_scans")
      .update({ status: "completed", completed_at: new Date().toISOString() })
      .eq("id", scanId).eq("started_by", auth.session.userId).eq("status", "running");
    if (finishError) { const incidentId = await captureSyncFailure(db, { userId: auth.session.userId, username: auth.session.username }, "scan_complete", scanId, finishError); return NextResponse.json({ error: "sync_failed", incidentId }, { status: 500 }); }
    await releaseGlobalDiscordRoleSync(db, scanId, true);
    await logEvent({
      discordId: auth.session.userId, username: auth.session.username, action: "staff.members.directory.scan",
      details: { scanId }, page: "/staff/members", userAgent: request.headers.get("user-agent") || "",
    });
    await resolveSyncFailures(db, "scan_complete", scanId, auth.session.userId);
    return NextResponse.json({ ok: true });
  }

  if (action === "scan_abort") {
    await db.from("discord_member_scans").update({ status: "failed", completed_at: new Date().toISOString() })
      .eq("id", scanId).eq("started_by", auth.session.userId).eq("status", "running");
    await releaseGlobalDiscordRoleSync(db, scanId, false, "The administrator stopped or interrupted the scan.");
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "invalid_action" }, { status: 400 });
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
  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 500) : "";
  if (!discordId || !roleId || !action || reason.length < 3) {
    return NextResponse.json({ error: "invalid_request", message: "A reason of at least 3 characters is required." }, { status: 400 });
  }
  if (discordId === getLockedOwnerDiscordId()) return NextResponse.json({ error: "protected_member" }, { status: 403 });
  const required = action === "assign" ? PERMISSIONS.MEMBERS_ROLES_ASSIGN : PERMISSIONS.MEMBERS_ROLES_REMOVE;
  if (!has(auth.access.permissions, required)) return NextResponse.json({ error: "permission_required", permission: required }, { status: 403 });
  const selfTarget = discordId === auth.session.userId;
  if (selfTarget && !auth.access.permissions.includes(PERMISSIONS.MEMBERS_SELF_MANAGE)) {
    return NextResponse.json({ error: "self_management_forbidden" }, { status: 403 });
  }
  const [{ data: existingProfile }, targetAccess, roles] = await Promise.all([
    db.from("profiles").select("discord_id,username").eq("discord_id", discordId).maybeSingle(),
    getUserAccess(discordId), listStaffRoles(db),
  ]);
  let profile = existingProfile;
  if (!profile && action === "assign") {
    // A saved Discord directory record is sufficient to provision a minimal Phoenix
    // profile for role assignment. A null last_login_at distinguishes this from OAuth login.
    const { data: directoryMember, error: directoryError } = await db.from("discord_member_directory")
      .select("discord_id,username,avatar").eq("discord_id", discordId).maybeSingle();
    if (directoryError) return NextResponse.json({ error: "member_lookup_failed" }, { status: 500 });
    if (directoryMember) {
      const { error: provisionError } = await db.from("profiles").upsert({
        discord_id: directoryMember.discord_id,
        username: directoryMember.username || directoryMember.discord_id,
        avatar: directoryMember.avatar || "",
        last_login_at: null,
      }, { onConflict: "discord_id", ignoreDuplicates: true });
      if (provisionError) return NextResponse.json({ error: "profile_provision_failed" }, { status: 500 });
      const { data: provisionedProfile, error: profileReadError } = await db.from("profiles")
        .select("discord_id,username").eq("discord_id", discordId).maybeSingle();
      if (profileReadError) return NextResponse.json({ error: "profile_lookup_failed" }, { status: 500 });
      profile = provisionedProfile;
    }
  }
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
  // A Phoenix role is only assignable from this directory when it has an explicit
  // Discord role mapping. Apply the Discord change first so the UI never reports a
  // successful website-only assignment as a completed role change.
  const discordRoleId = role.discord_role_id
    || role.description.match(/Imported from Discord role ([0-9]{15,22})/)?.[1]
    || null;
  if (!discordRoleId) {
    return NextResponse.json({ error: "discord_role_not_linked" }, { status: 409 });
  }
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) {
    return NextResponse.json({ error: "discord_not_configured" }, { status: 503 });
  }

  const discordAction = action === "assign" ? "PUT" : "DELETE";
  const discordUrl = `https://discord.com/api/v10/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(discordId)}/roles/${encodeURIComponent(discordRoleId)}`;
  let discordResponse: Response;
  try {
    discordResponse = await discordApiFetch(discordUrl, {
      method: discordAction,
      headers: {
        Authorization: `Bot ${botToken}`,
        "X-Audit-Log-Reason": encodeURIComponent(`Phoenix RP staff role ${action}: ${reason}`.slice(0, 450)),
      },
      cache: "no-store",
    });
  } catch (error) {
    const incidentId = await captureRoleSyncFailure(db, { userId: auth.session.userId, username: auth.session.username }, {
      action, discordId, roleId, roleName: role.name, status: 502, error: "discord_request_failed", exception: error,
    });
    return NextResponse.json({ error: "discord_request_failed", incidentId }, { status: 502 });
  }
  if (!discordResponse.ok) {
    const discordBody = await discordResponse.text().catch(() => "");
    let discordError: { code?: number; message?: string } = {};
    try { discordError = JSON.parse(discordBody) as typeof discordError; } catch { /* Keep the status and safe response excerpt. */ }
    const capture = async (error: string) => captureRoleSyncFailure(db, { userId: auth.session.userId, username: auth.session.username }, {
      action, discordId, roleId, roleName: role.name, status: discordResponse.status, error,
      discordCode: typeof discordError.code === "number" ? discordError.code : null,
      discordMessage: typeof discordError.message === "string" ? discordError.message : discordBody.slice(0, 500),
    });
    if (discordResponse.status === 404 && discordError.code === 10007) {
      const incidentId = await capture("discord_member_not_in_guild");
      return NextResponse.json({ error: "discord_member_not_in_guild", incidentId }, { status: 409 });
    }
    if (discordResponse.status === 404 && discordError.code === 10011) {
      const incidentId = await capture("discord_role_not_found");
      return NextResponse.json({ error: "discord_role_not_found", incidentId }, { status: 409 });
    }
    if (discordResponse.status === 403) {
      const incidentId = await capture("discord_bot_missing_permissions");
      return NextResponse.json({ error: "discord_bot_missing_permissions", incidentId }, { status: 502 });
    }
    const incidentId = await capture("discord_role_update_failed");
    return NextResponse.json({ error: "discord_role_update_failed", incidentId }, { status: 502 });
  }

  let databaseError: string | null = null;
  if (action === "assign") {
    const { error } = await db.from("staff_user_roles").upsert(
      { discord_id: discordId, role_id: roleId, assignment_source: "manual" }, { onConflict: "discord_id,role_id" },
    );
    databaseError = error?.message ?? null;
  } else {
    const { error } = await db.from("staff_user_roles").delete().eq("discord_id", discordId).eq("role_id", roleId);
    databaseError = error?.message ?? null;
  }
  if (databaseError) {
    // Compensate Discord if the Phoenix database write fails.
    try {
      await discordApiFetch(discordUrl, {
        method: action === "assign" ? "DELETE" : "PUT",
        headers: { Authorization: `Bot ${botToken}` },
        cache: "no-store",
      });
    } catch (rollbackError) {
      console.error("[Phoenix RP] Discord role compensation failed after database error", rollbackError);
    }
    return NextResponse.json({ error: "role_database_update_failed" }, { status: 500 });
  }
  await logEvent({
    discordId: auth.session.userId, username: auth.session.username,
    action: action === "assign" ? "staff.member.role.assign" : "staff.member.role.remove",
    details: { targetDiscordId: discordId, targetUsername: profile.username, roleId, roleName: role.name, selfTarget, reason },
    page: "/staff/members", userAgent: request.headers.get("user-agent") || "",
  });
  return NextResponse.json({ ok: true });
}
