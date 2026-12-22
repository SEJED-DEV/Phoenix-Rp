import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { logEvent } from "@/lib/audit";
import { fetchDiscordRoles, mapDiscordRoles } from "@/lib/discord-roles";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS, isProtectedRoleName } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { importAllDiscordRoles } from "@/lib/discord-role-sync";

export async function POST(request: Request) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !isOwner(session.userId) || !access?.permissions.includes(PERMISSIONS.ROLES_MANAGE)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (body.all === true) {
    try {
      const result = await importAllDiscordRoles(db, undefined, true);
      await logEvent({
        discordId: session.userId, username: session.username,
        action: "staff.role.import-discord-all", details: result,
        page: "/staff/settings/roles", userAgent: request.headers.get("user-agent") || "",
      });
      return NextResponse.json({ ok: true, ...result });
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : "discord_role_import_failed" }, { status: 502 });
    }
  }
  const rawIds = [body.roleIds, body.ids, body.selectedIds].find(Array.isArray);
  const requestedIds = Array.isArray(rawIds)
    ? rawIds.filter((id): id is string => typeof id === "string" && id.trim().length > 0)
    : [];

  let roles = mapDiscordRoles(body.roles).filter((role) => !isProtectedRoleName(role.name));

  // Preferred path: client sends selected IDs; server resolves them from Discord.
  if (requestedIds.length) {
    const discord = await fetchDiscordRoles();
    if (!discord.ok) {
      return NextResponse.json({ error: discord.error || "discord_request_failed" }, { status: 400 });
    }
    const selected = new Set(requestedIds);
    roles = discord.roles.filter((role) => selected.has(role.id) && !isProtectedRoleName(role.name));
    if (roles.length) {
      const { error } = await db.from("discord_role_sync_exclusions").delete().in("discord_role_id", roles.map((role) => role.id));
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (!roles.length) {
      return NextResponse.json(
        { error: "selected_roles_not_found", requested: requestedIds.length, available: discord.roles.length },
        { status: 400 }
      );
    }
  } else if (!roles.length) {
    return NextResponse.json({ error: "no_roles_selected" }, { status: 400 });
  }

  const { data: existing, error: lookupError } = await db.from("staff_roles").select("id,name,discord_role_id,description");
  if (lookupError) return NextResponse.json({ error: lookupError.message }, { status: 400 });
  const existingByName = new Map(
    ((existing ?? []) as { id: string; name: string; discord_role_id: string | null; description: string }[])
      .map((row) => [row.name.toLowerCase(), row])
  );

  // If a Phoenix role already exists under the same name, link it instead of
  // creating a duplicate role. Never overwrite an existing different mapping.
  for (const discordRole of roles) {
    const existingRole = existingByName.get(discordRole.name.toLowerCase());
    if (!existingRole || existingRole.discord_role_id) continue;
    const { error } = await db.from("staff_roles")
      .update({ discord_role_id: discordRole.id })
      .eq("id", existingRole.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const maxRes = await db.from("staff_roles").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const baseSort = ((maxRes.data as { sort_order?: number | null } | null)?.sort_order ?? -1) + 1;

  const toInsert = roles
    .filter((role) => !existingByName.has(role.name.toLowerCase()))
    .sort((a, b) => b.position - a.position)
    .map((role, index) => ({
      name: role.name,
      color: role.color,
      icon: "user",
      description: `Imported from Discord role ${role.id}`,
      discord_role_id: role.id,
      is_system: false,
      locked: false,
      sort_order: baseSort + index,
    }));

  if (toInsert.length) {
    const { error } = await db.from("staff_roles").insert(toInsert);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logEvent({
    discordId: session.userId,
    username: session.username,
    action: "staff.role.import-discord",
    details: { imported: toInsert.length, skipped: roles.length - toInsert.length },
    page: "/staff/settings",
    userAgent: request.headers.get("user-agent") || "",
  });

  return NextResponse.json({ ok: true, imported: toInsert.length, skipped: roles.length - toInsert.length });
}
