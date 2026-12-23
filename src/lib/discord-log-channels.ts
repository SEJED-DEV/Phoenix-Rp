export type DiscordLogChannel = { id: string; name: string };
export type DiscordLogSource = "discord" | "fivem";

type ChannelConfig = Record<DiscordLogSource, DiscordLogChannel[]>;

function parseChannels(value: unknown): DiscordLogChannel[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 30).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    if (typeof row.id !== "string" || !/^\d{15,22}$/.test(row.id)) return [];
    if (typeof row.name !== "string" || !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(row.name)) return [];
    return [{ id: row.id, name: row.name }];
  });
}

/** Server-only Discord log allow-list. IDs are supplied by the installation environment. */
export function getDiscordLogChannels(): ChannelConfig {
  const raw = process.env.DISCORD_LOG_CHANNELS_JSON;
  if (!raw) return { discord: [], fivem: [] };
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      discord: parseChannels(parsed.discord),
      fivem: parseChannels(parsed.fivem),
    };
  } catch {
    return { discord: [], fivem: [] };
  }
}
