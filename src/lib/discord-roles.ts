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

export async function discordApiFetch(url: string, init: RequestInit = {}, maxAttempts = 4): Promise<Response> {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(12000) });
    if (response.status !== 429 || attempt === maxAttempts - 1) return response;
    const payload = await response.json().catch(() => ({})) as { retry_after?: unknown };
    const bodyDelay = typeof payload.retry_after === "number" ? payload.retry_after * 1000 : 0;
    const headerDelay = Number(response.headers.get("retry-after") || 0) * 1000;
    await wait(Math.max(1000, Math.ceil(bodyDelay || headerDelay || 1000)) + 150);
  }
  throw new Error("Discord retry loop ended unexpectedly.");
}

export async function fetchDiscordRoles() {
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!token || !guildId) {
    return { ok: false as const, error: "discord_not_configured", roles: [] as DiscordRole[] };
  }
  try {
    const response = await discordApiFetch(
      `https://discord.com/api/v10/guilds/${encodeURIComponent(guildId)}/roles`,
      { headers: { Authorization: `Bot ${token}` }, cache: "no-store" },
    );
    if (!response.ok) return { ok: false as const, error: "discord_request_failed", roles: [] as DiscordRole[] };
    const payload = (await response.json()) as unknown;
    return { ok: true as const, error: null, roles: mapDiscordRoles(payload) };
  } catch {
    return { ok: false as const, error: "discord_request_failed", roles: [] as DiscordRole[] };
  }
}

export type DiscordRoleMember = {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
};

export type DiscordGuildMember = {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  roleIds: string[];
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function memberAvatar(userId: string, avatarHash: string | null | undefined) {
  return avatarHash
    ? `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.png?size=96`
    : "https://cdn.discordapp.com/embed/avatars/0.png";
}

/**
 * Fetch one Discord guild-member page. The caller advances using nextAfter.
 * Discord 429 responses are retried only after Discord's retry_after value;
 * callers also receive the bucket reset delay when the current page exhausts it.
 */
function describeDiscordNetworkFailure(error: unknown) {
  const value = error instanceof Error ? error : new Error(String(error ?? "Unknown network failure"));
  const cause = value.cause && typeof value.cause === "object" ? value.cause as Record<string, unknown> : null;
  const code = typeof cause?.code === "string" ? cause.code : null;
  const syscall = typeof cause?.syscall === "string" ? cause.syscall : null;
  const causeName = typeof cause?.name === "string" ? cause.name : null;
  return {
    name: value.name.slice(0, 80),
    message: value.message.slice(0, 240),
    causeName,
    code,
    syscall,
  };
}

export async function fetchDiscordGuildMembersPage(after?: string | null) {
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!token || !guildId) {
    return { ok: false as const, error: "discord_not_configured", members: [] as DiscordGuildMember[] };
  }

  const url = new URL(`https://discord.com/api/v10/guilds/${encodeURIComponent(guildId)}/members`);
  url.searchParams.set("limit", "1000");
  if (after && after !== "0") url.searchParams.set("after", after);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { Authorization: `Bot ${token}` },
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      });

      if (response.status === 429) {
        const payload = await response.json().catch(() => ({})) as { retry_after?: unknown };
        const bodyDelay = typeof payload.retry_after === "number" ? payload.retry_after * 1000 : 0;
        const headerDelay = Number(response.headers.get("retry-after") || 0) * 1000;
        const retryAfterMs = Math.max(1000, Math.ceil(bodyDelay || headerDelay || 1000));
        if (attempt === 3) {
          return { ok: false as const, error: "discord_rate_limited", retryAfterMs, members: [] as DiscordGuildMember[] };
        }
        await wait(retryAfterMs + 150);
        continue;
      }

      if (response.status === 403) {
        return { ok: false as const, error: "members_intent_required", members: [] as DiscordGuildMember[] };
      }
      if (!response.ok) {
        return { ok: false as const, error: "discord_request_failed", members: [] as DiscordGuildMember[] };
      }

      const batch = await response.json() as Array<{
        user?: { id?: string; username?: string; global_name?: string | null; avatar?: string | null };
        roles?: string[];
      }>;
      const members = batch.flatMap((entry): DiscordGuildMember[] => {
        const user = entry.user;
        if (!user?.id) return [];
        const username = user.username || "Unknown user";
        return [{
          id: user.id,
          username,
          displayName: user.global_name || username,
          avatar: memberAvatar(user.id, user.avatar),
          roleIds: Array.isArray(entry.roles) ? entry.roles.filter((roleId): roleId is string => typeof roleId === "string") : [],
        }];
      });

      const lastId = batch.length ? batch[batch.length - 1]?.user?.id : undefined;
      const nextAfter = batch.length === 1000 && lastId && lastId !== after ? lastId : null;
      const remainingHeader = response.headers.get("x-ratelimit-remaining");
      const resetAfterHeader = response.headers.get("x-ratelimit-reset-after");
      const remaining = remainingHeader === null ? Number.NaN : Number(remainingHeader);
      const resetAfter = resetAfterHeader === null ? Number.NaN : Number(resetAfterHeader);
      const waitMs = Number.isFinite(remaining) && remaining <= 0 && Number.isFinite(resetAfter)
        ? Math.max(0, Math.ceil(resetAfter * 1000) + 150)
        : 0;

      return { ok: true as const, error: null, members, nextAfter, waitMs };
    } catch (error) {
      const diagnostic = describeDiscordNetworkFailure(error);
      if (attempt === 3) {
        return { ok: false as const, error: "discord_network_error", diagnostic, members: [] as DiscordGuildMember[] };
      }
      await wait(Math.min(1000 * (attempt + 1), 3000));
    }
  }

  return { ok: false as const, error: "discord_rate_limited", retryAfterMs: 1000, members: [] as DiscordGuildMember[] };
}


/**
 * Fetch every member holding a Discord role. Pagination is sequential and uses
 * the same Discord-provided rate-limit reset information as the full directory.
 */
export async function fetchDiscordRoleMembers(roleId: string) {
  const members: DiscordRoleMember[] = [];
  const seen = new Set<string>();
  let after: string | null = null;

  while (true) {
    const page = await fetchDiscordGuildMembersPage(after);
    if (!page.ok) {
      return {
        ok: false as const,
        error: page.error,
        ...( "retryAfterMs" in page ? { retryAfterMs: page.retryAfterMs } : {}),
        members: [] as DiscordRoleMember[],
      };
    }

    for (const member of page.members) {
      if (member.roleIds?.includes(roleId)) {
        members.push({
          id: member.id,
          username: member.username,
          displayName: member.displayName,
          avatar: member.avatar,
        });
      }
    }

    const nextAfter = page.nextAfter || null;
    if (!nextAfter) break;
    if (seen.has(nextAfter) || nextAfter === after) {
      return { ok: false as const, error: "discord_pagination_loop", members: [] as DiscordRoleMember[] };
    }
    seen.add(nextAfter);
    after = nextAfter;
    if (page.waitMs > 0) await wait(page.waitMs);
  }

  return { ok: true as const, error: null, members };
}
