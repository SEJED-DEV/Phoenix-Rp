import { fetchDiscordGuildMembersPage, fetchDiscordRoles, type DiscordGuildMember, type DiscordRole } from "@/lib/discord-roles";
import { saveDiscordMemberSnapshots } from "@/lib/member-directory";
import { isProtectedRoleName } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";

type Db = NonNullable<ReturnType<typeof createAdminClient>>;
type RoleRow = { id: string; name: string; discord_role_id: string | null; sort_order: number | null };
type AssignmentRow = { discord_id: string; role_id: string };

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runRoleSyncStage<T>(stage: string, operation: () => Promise<T>): Promise<T> {
  try { return await operation(); }
  catch (cause) { throw new Error(stage, { cause }); }
}

export async function importAllDiscordRoles(db: Db, sourceRoles?: DiscordRole[], resetExclusions = false) {
  const fetched = sourceRoles ? null : await fetchDiscordRoles();
  if (fetched && !fetched.ok) throw new Error(fetched.error);
  if (resetExclusions) {
    const { error } = await db.from("discord_role_sync_exclusions").delete().neq("discord_role_id", "");
    if (error) throw new Error(error.message);
  }
  const { data: excludedRows, error: exclusionsError } = await db.from("discord_role_sync_exclusions").select("discord_role_id");
  if (exclusionsError) throw new Error(exclusionsError.message);
  const excludedIds = new Set((excludedRows ?? []).map((row) => row.discord_role_id as string));
  const roles = (sourceRoles || (fetched?.ok ? fetched.roles : []))
    .filter((role) => !isProtectedRoleName(role.name) && !excludedIds.has(role.id));
  const { data: existingData, error: existingError } = await db.from("staff_roles")
    .select("id,name,discord_role_id,sort_order");
  if (existingError) throw new Error(`role_mapping_read: ${existingError.message}`);
  const existing = (existingData ?? []) as RoleRow[];
  const byDiscordId = new Map(existing.filter((role) => role.discord_role_id).map((role) => [role.discord_role_id!, role]));
  const byName = new Map(existing.map((role) => [role.name.toLowerCase(), role]));
  let maxOrder = existing.reduce((max, role) => Math.max(max, role.sort_order ?? -1), -1);
  const inserts: Array<Record<string, unknown>> = [];
  let linked = 0;
  let skipped = 0;

  for (const role of [...roles].sort((a, b) => b.position - a.position)) {
    if (byDiscordId.has(role.id)) { skipped += 1; continue; }
    const sameName = byName.get(role.name.toLowerCase());
    if (sameName && !sameName.discord_role_id) {
      const { error } = await db.from("staff_roles").update({ discord_role_id: role.id }).eq("id", sameName.id);
      if (error) throw new Error(error.message);
      byDiscordId.set(role.id, { ...sameName, discord_role_id: role.id });
      linked += 1;
      continue;
    }
    let name = role.name;
    if (sameName) {
      const base = `${role.name} · Discord ${role.id.slice(-4)}`;
      name = base;
      let suffix = 2;
      while (byName.has(name.toLowerCase())) {
        name = `${base}-${suffix}`;
        suffix += 1;
      }
    }
    const row = {
      name, color: role.color, icon: "user",
      description: `Automatically imported from Discord role ${role.id}`,
      discord_role_id: role.id, is_system: false, locked: false,
      sort_order: ++maxOrder,
    };
    inserts.push(row);
    byName.set(name.toLowerCase(), { id: "", name, discord_role_id: role.id, sort_order: maxOrder });
    byDiscordId.set(role.id, { id: "", name, discord_role_id: role.id, sort_order: maxOrder });
  }

  if (inserts.length) {
    const { error } = await db.from("staff_roles").insert(inserts);
    if (error) throw new Error(error.message);
  }
  return { total: roles.length, imported: inserts.length, linked, skipped };
}

export async function syncDiscordMemberRoleAssignments(db: Db, members: DiscordGuildMember[]) {
  if (!members.length) return;
  const ids = members.map((member) => member.id);
  const [mappingsResult, existingResult] = await Promise.all([
    runRoleSyncStage("role_mapping_read", async () => await db.from("staff_roles").select("id,discord_role_id").not("discord_role_id", "is", null)),
    runRoleSyncStage("role_assignments_read", async () => await db.from("staff_user_roles").select("discord_id,role_id").eq("assignment_source", "discord").in("discord_id", ids)),
  ]);
  const { data: mappingsData, error: mappingsError } = mappingsResult;
  const { data: existingData, error: existingError } = existingResult;
  if (mappingsError) throw new Error(`role_mapping_read: ${mappingsError.message}`);
  if (existingError) throw new Error(`role_assignments_read: ${existingError.message}`);

  const roleMap = new Map(((mappingsData ?? []) as Array<{ id: string; discord_role_id: string | null }>)
    .filter((role) => role.discord_role_id).map((role) => [role.discord_role_id!, role.id]));
  const desired = new Set<string>();
  const additions: Array<{ discord_id: string; role_id: string; assignment_source: "discord" }> = [];
  for (const member of members) {
    for (const discordRoleId of member.roleIds) {
      const siteRoleId = roleMap.get(discordRoleId);
      if (!siteRoleId) continue;
      const key = `${member.id}:${siteRoleId}`;
      desired.add(key);
      additions.push({ discord_id: member.id, role_id: siteRoleId, assignment_source: "discord" });
    }
  }

  const existing = (existingData ?? []) as AssignmentRow[];
  const stale = existing.filter((row) => !desired.has(`${row.discord_id}:${row.role_id}`));
  for (let index = 0; index < stale.length; index += 40) {
    const batch = stale.slice(index, index + 40);
    const filter = batch.map((row) => `and(discord_id.eq.${row.discord_id},role_id.eq.${row.role_id})`).join(",");
    const { error } = await runRoleSyncStage("role_assignments_delete", async () =>
      await db.from("staff_user_roles").delete().eq("assignment_source", "discord").or(filter));
    if (error) throw new Error(`role_assignments_delete: ${error.message}`);
  }

  const uniqueAdditions = [...new Map(additions.map((row) => [`${row.discord_id}:${row.role_id}`, row])).values()];
  for (let index = 0; index < uniqueAdditions.length; index += 500) {
    const { error } = await runRoleSyncStage("role_assignments_upsert", async () =>
      await db.from("staff_user_roles").upsert(uniqueAdditions.slice(index, index + 500), {
        onConflict: "discord_id,role_id", ignoreDuplicates: true,
      }));
    if (error) throw new Error(`role_assignments_upsert: ${error.message}`);
  }
}

export async function syncDiscordMemberPage(db: Db, members: DiscordGuildMember[], scanId: string) {
  await saveDiscordMemberSnapshots(db, members, scanId);
  await syncDiscordMemberRoleAssignments(db, members);
}

export async function runDiscordRoleDirectoryScan(db: Db, scanId: string, onProgress?: (count: number, pages: number) => void | Promise<void>) {
  const imported = await importAllDiscordRoles(db);
  let after: string | null = null;
  let count = 0;
  let pages = 0;
  const seen = new Set<string>();
  while (true) {
    const page = await fetchDiscordGuildMembersPage(after);
    if (!page.ok) throw new Error(page.error);
    await syncDiscordMemberPage(db, page.members, scanId);
    count += page.members.length;
    pages += 1;
    await onProgress?.(count, pages);
    if (!page.nextAfter) break;
    if (seen.has(page.nextAfter) || page.nextAfter === after) throw new Error("Discord returned a repeated pagination cursor.");
    seen.add(page.nextAfter);
    after = page.nextAfter;
    if (page.waitMs > 0) await wait(page.waitMs);
  }
  await finalizeDiscordMemberDirectoryScan(db, scanId);
  return { count, pages, imported };
}

export async function acquireGlobalDiscordRoleSync(db: Db, lockToken: string, actor: string, force: boolean) {
  const { data, error } = await db.rpc("acquire_discord_role_sync", {
    p_lock_token: lockToken, p_actor: actor, p_force: force,
  });
  if (error) throw new Error(error.message);
  const result = Array.isArray(data) ? data[0] : data;
  return result as { acquired: boolean; reason: string; last_completed_at: string | null; locked_until: string | null };
}

export async function renewGlobalDiscordRoleSync(db: Db, lockToken: string) {
  const { data, error } = await db.from("discord_role_sync_state").update({
    locked_until: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
  }).eq("id", 1).eq("lock_token", lockToken).select("id").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("The global Discord sync lease expired or was replaced.");
}

export async function releaseGlobalDiscordRoleSync(db: Db, lockToken: string, success: boolean, errorMessage = "") {
  const { error } = await db.from("discord_role_sync_state").update({
    lock_token: null, locked_until: null,
    ...(success ? { last_completed_at: new Date().toISOString(), last_error: null } : { last_error: errorMessage.slice(0, 500) }),
  }).eq("id", 1).eq("lock_token", lockToken);
  if (error) throw new Error(error.message);
}

export async function markDiscordMembersDeparted(db: Db, discordIds: string[]) {
  if (!discordIds.length) return;
  const { data, error } = await db.from("discord_member_directory")
    .select("discord_id,role_ids").eq("is_in_guild", true).in("discord_id", discordIds);
  if (error) throw new Error(`role_assignments_upsert: ${error.message}`);
  const rows = (data ?? []) as Array<{ discord_id: string; role_ids: string[] | null }>;
  if (!rows.length) return;
  const now = new Date().toISOString();
  const events = rows.flatMap((row) => (row.role_ids ?? []).map((roleId) => ({
    discord_id: row.discord_id, role_id: roleId, role_name: "",
    action: "removed", reason: "Member left the Discord server.",
    source: "discord_departure", created_at: now,
  })));
  if (events.length) {
    const { error: eventError } = await db.from("discord_member_role_events").insert(events);
    if (eventError) throw new Error(eventError.message);
  }
  const ids = rows.map((row) => row.discord_id);
  const { error: updateError } = await db.from("discord_member_directory")
    .update({ is_in_guild: false, role_ids: [], last_role_sync_at: now }).in("discord_id", ids);
  if (updateError) throw new Error(updateError.message);
  for (let index = 0; index < ids.length; index += 500) {
    const { error: assignmentError } = await db.from("staff_user_roles")
      .delete().eq("assignment_source", "discord").in("discord_id", ids.slice(index, index + 500));
    if (assignmentError) throw new Error(assignmentError.message);
  }
}

export async function finalizeDiscordMemberDirectoryScan(db: Db, scanId: string) {
  const { data, error } = await db.from("discord_member_directory").select("discord_id")
    .eq("is_in_guild", true).or(`last_scan_id.is.null,last_scan_id.neq.${scanId}`);
  if (error) throw new Error(error.message);
  await markDiscordMembersDeparted(db, (data ?? []).map((row) => row.discord_id as string));
}
