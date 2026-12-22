import { createAdminClient } from "@/lib/supabase/admin";
import type { DiscordGuildMember } from "@/lib/discord-roles";
type Db = NonNullable<ReturnType<typeof createAdminClient>>;
type StoredMember = { discord_id: string; role_ids: string[] | null };

const DIRECTORY_READ_RETRY_DELAYS_MS = [250, 750] as const;
const TRANSIENT_DIRECTORY_NETWORK_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EAI_AGAIN",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
]);

function isTransientDirectoryReadFailure(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth += 1) {
    const value = current as { name?: unknown; message?: unknown; code?: unknown; cause?: unknown };
    if (value.name === "TypeError" && value.message === "fetch failed") return true;
    if (typeof value.code === "string" && TRANSIENT_DIRECTORY_NETWORK_CODES.has(value.code)) return true;
    current = value.cause;
  }
  return false;
}

export async function retryDirectoryRead<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      const delay = DIRECTORY_READ_RETRY_DELAYS_MS[attempt];
      if (delay === undefined || !isTransientDirectoryReadFailure(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

async function runDirectoryStage<T>(stage: string, operation: () => Promise<T>): Promise<T> {
  try { return await operation(); }
  catch (cause) { throw new Error(stage, { cause }); }
}

export async function saveDiscordMemberSnapshots(db: Db, members: DiscordGuildMember[], scanId?: string) {
  if (!members.length) return;
  const ids = members.map((member) => member.id);
  const { data: previousRows, error: readError } = await runDirectoryStage("directory_read", () =>
    retryDirectoryRead(async () =>
      await db.from("discord_member_directory").select("discord_id,role_ids").in("discord_id", ids)));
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

/**
 * Persist one Discord API page through the atomic database procedure.
 * Directory snapshots, role history, and Discord-sourced role assignments either
 * commit together or roll back together.
 */
export async function persistDiscordMemberPage(db: Db, members: DiscordGuildMember[], scanId: string) {
  if (!members.length) return 0;
  const payload = members.map((member) => ({
    id: member.id,
    username: member.username,
    displayName: member.displayName,
    avatar: member.avatar,
    roleIds: member.roleIds,
  }));
  const { data, error } = await db.rpc("apply_discord_member_page", {
    p_scan_id: scanId,
    p_members: payload,
  });
  if (error) throw new Error(`directory_page_transaction: ${error.message}`);
  if (typeof data !== "number" || data !== members.length) {
    throw new Error("directory_page_transaction: database returned an unexpected member count");
  }
  return data;
}
