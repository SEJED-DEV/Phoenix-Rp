import { createAdminClient } from "@/lib/supabase/admin";
import type { DiscordGuildMember } from "@/lib/discord-roles";
type Db = NonNullable<ReturnType<typeof createAdminClient>>;
type StoredMember = { discord_id: string; role_ids: string[] | null };

async function runDirectoryStage<T>(stage: string, operation: () => Promise<T>): Promise<T> {
  try { return await operation(); }
  catch (cause) { throw new Error(stage, { cause }); }
}

export async function saveDiscordMemberSnapshots(db: Db, members: DiscordGuildMember[], scanId?: string) {
  if (!members.length) return;
  const ids = members.map((member) => member.id);
  const { data: previousRows, error: readError } = await runDirectoryStage("directory_read", async () =>
    await db.from("discord_member_directory").select("discord_id,role_ids").in("discord_id", ids));
  if (readError) throw new Error(`directory_read: ${readError.message}`);
  const previous = new Map(((previousRows ?? []) as StoredMember[]).map((row) => [row.discord_id, row]));
  const now = new Date().toISOString();
  const rows: Array<Record<string, unknown>> = [];
  const events: Array<Record<string, unknown>> = [];
  for (const member of members) {
    const old = previous.get(member.id);
    const oldIds = new Set(old?.role_ids ?? []);
    const nextIds = new Set(member.roleIds);
    if (old) {
      for (const roleId of nextIds) if (!oldIds.has(roleId)) events.push({
        discord_id: member.id, role_id: roleId, role_name: '', action: "added",
        reason: "Detected during directory sync. Open the profile to inspect the Discord audit entry.", source: "discord_scan",
      });
      for (const roleId of oldIds) if (!nextIds.has(roleId)) events.push({
        discord_id: member.id, role_id: roleId, role_name: '', action: "removed",
        reason: "Detected during directory sync. Open the profile to inspect the Discord audit entry.", source: "discord_scan",
      });
    }
    const row: Record<string, unknown> = {
      discord_id: member.id, username: member.username, display_name: member.displayName,
      avatar: member.avatar, role_ids: member.roleIds, is_in_guild: true,
      last_seen_at: now, last_role_sync_at: now,
    };
    if (!old) row.first_seen_at = now;
    if (scanId) row.last_scan_id = scanId;
    rows.push(row);
  }
  const { error: saveError } = await runDirectoryStage("directory_upsert", async () =>
    await db.from("discord_member_directory").upsert(rows, { onConflict: "discord_id" }));
  if (saveError) throw new Error(`directory_upsert: ${saveError.message}`);
  if (events.length) {
    const { error } = await runDirectoryStage("role_events_insert", async () =>
      await db.from("discord_member_role_events").insert(events));
    if (error) throw new Error(`role_events_insert: ${error.message}`);
  }
}
export async function saveDiscordMemberSnapshot(db: Db, member: DiscordGuildMember) {
  return saveDiscordMemberSnapshots(db, [member]);
}
