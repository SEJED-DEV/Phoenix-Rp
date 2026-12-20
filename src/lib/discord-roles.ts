export type DiscordRole = {
  id: string;
  name: string;
  color: string;
  position: number;
};

export type DiscordStatus = {
  configured: boolean;
  botConfigured: boolean;
  guildConfigured: boolean;
  botUsername: string;
  guildName: string;
  error: string | null;
};

export async function fetchDiscordStatus(): Promise<DiscordStatus> {
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  const status: DiscordStatus = {
    configured: !!token && !!guildId,
    botConfigured: !!token,
    guildConfigured: !!guildId,
    botUsername: "",
    guildName: "",
    error: null,
  };
  if (!token || !guildId) return status;

  try {
    const [botRes, guildRes] = await Promise.all([
      fetch("https://discord.com/api/v10/users/@me", {
        headers: { Authorization: `Bot ${token}` },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      }),
      fetch(`https://discord.com/api/v10/guilds/${encodeURIComponent(guildId)}`, {
        headers: { Authorization: `Bot ${token}` },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      }),
    ]);
    if (!botRes.ok || !guildRes.ok) {
      status.error = "Discord rejected the bot credentials. Check the server environment.";
      return status;
    }
    const bot = (await botRes.json()) as { username?: unknown };
    const guild = (await guildRes.json()) as { name?: unknown };
    status.botUsername = typeof bot.username === "string" ? bot.username : "";
    status.guildName = typeof guild.name === "string" ? guild.name : "";
  } catch {
    status.error = "Could not reach Discord. Check the bot connection.";
  }
  return status;
}

type RawDiscordRole = {
  id?: unknown;
  name?: unknown;
  color?: unknown;
  managed?: unknown;
  position?: unknown;
  tags?: unknown;
};

function toHexColor(value: unknown) {
  if (typeof value === "string") {
    const v = value.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toLowerCase();
  }
  const color = typeof value === "number" ? value : 0;
  if (!color) return "#5865f2";
  return `#${color.toString(16).padStart(6, "0").slice(0, 6)}`;
}

export function mapDiscordRoles(value: unknown): DiscordRole[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry): DiscordRole | null => {
      if (!entry || typeof entry !== "object") return null;
      const role = entry as RawDiscordRole;
      const id = typeof role.id === "string" ? role.id.trim() : "";
      const name = typeof role.name === "string" ? role.name.trim() : "";
      const tags = role.tags && typeof role.tags === "object" ? (role.tags as Record<string, unknown>) : null;
      const isManaged = role.managed === true || !!tags?.bot_id || !!tags?.integration_id || !!tags?.premium_subscriber;
      if (!id || !name || name === "@everyone" || isManaged) {
        return null;
      }
      const position = typeof role.position === "number" ? role.position : 0;
      return { id, name: name.slice(0, 40), color: toHexColor(role.color), position };
    })
    .filter((role): role is DiscordRole => role !== null);
}

export async function fetchDiscordRoles() {
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!token || !guildId) {
    return { ok: false as const, error: "discord_not_configured", roles: [] as DiscordRole[] };
  }

  try {
    const response = await fetch(
      `https://discord.com/api/v10/guilds/${encodeURIComponent(guildId)}/roles`,
      {
        headers: { Authorization: `Bot ${token}` },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!response.ok) {
      return { ok: false as const, error: "discord_request_failed", roles: [] as DiscordRole[] };
    }
    const payload = (await response.json()) as unknown;
    return { ok: true as const, error: null, roles: mapDiscordRoles(payload) };
  } catch {
    return { ok: false as const, error: "discord_request_failed", roles: [] as DiscordRole[] };
  }
}
