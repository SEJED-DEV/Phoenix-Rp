export type MemberRoleLookup =
  | { ok: true; roleIds: string[] }
  | { ok: false; error: "discord_not_configured" | "discord_request_failed" | "member_not_found" };

export async function fetchDiscordMemberRoleIds(discordId: string): Promise<MemberRoleLookup> {
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!token || !guildId) return { ok: false, error: "discord_not_configured" };

  try {
    const response = await fetch(
      `https://discord.com/api/v10/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(discordId)}`,
      {
        headers: { Authorization: `Bot ${token}` },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      }
    );
    if (response.status === 404) return { ok: false, error: "member_not_found" };
    if (!response.ok) return { ok: false, error: "discord_request_failed" };
    const payload = (await response.json()) as { roles?: unknown };
    const roleIds = Array.isArray(payload.roles)
      ? [...new Set(payload.roles.filter((r): r is string => typeof r === "string" && r.trim().length > 0))]
      : [];
    return { ok: true, roleIds };
  } catch {
    return { ok: false, error: "discord_request_failed" };
  }
}
