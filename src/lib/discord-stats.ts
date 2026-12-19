export type DiscordGuildStats = {
  available: boolean;
  name: string;
  members: number;
  online: number;
  roles: number;
  boosts: number;
  boostTier: number;
};

type GuildPayload = {
  name?: string;
  approximate_member_count?: number;
  approximate_presence_count?: number;
  premium_subscription_count?: number;
  premium_tier?: number;
};

type RolePayload = { id?: string };

let cached: { at: number; value: DiscordGuildStats } | null = null;
const CACHE_MS = 60_000;

export function emptyGuildStats(): DiscordGuildStats {
  return {
    available: false,
    name: "Discord server",
    members: 0,
    online: 0,
    roles: 0,
    boosts: 0,
    boostTier: 0,
  };
}

export function normalizeGuildStats(guild: GuildPayload, roles: RolePayload[]): DiscordGuildStats {
  return {
    available: true,
    name: typeof guild.name === "string" && guild.name.trim() ? guild.name : "Discord server",
    members: Number.isFinite(guild.approximate_member_count) ? Number(guild.approximate_member_count) : 0,
    online: Number.isFinite(guild.approximate_presence_count) ? Number(guild.approximate_presence_count) : 0,
    roles: Array.isArray(roles) ? roles.length : 0,
    boosts: Number.isFinite(guild.premium_subscription_count) ? Number(guild.premium_subscription_count) : 0,
    boostTier: Number.isFinite(guild.premium_tier) ? Number(guild.premium_tier) : 0,
  };
}

async function discordGet<T>(token: string, path: string): Promise<T | null> {
  try {
    const res = await fetch(`https://discord.com/api/v10${path}`, {
      headers: { Authorization: `Bot ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function getDiscordGuildStats(): Promise<DiscordGuildStats> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;

  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!token || !guildId) return emptyGuildStats();

  const [guild, roles] = await Promise.all([
    discordGet<GuildPayload>(token, `/guilds/${encodeURIComponent(guildId)}?with_counts=true`),
    discordGet<RolePayload[]>(token, `/guilds/${encodeURIComponent(guildId)}/roles`),
  ]);

  if (!guild) return emptyGuildStats();
  const value = normalizeGuildStats(guild, Array.isArray(roles) ? roles : []);
  cached = { at: Date.now(), value };
  return value;
}
