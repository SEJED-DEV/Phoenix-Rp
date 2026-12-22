import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { discordApiFetch } from "@/lib/discord-roles";

const GUILD_ID = "1537457377689866431";
const SOURCES = {
  discord: [
    { id: "1537457796755493065", name: "all-logs" },
    { id: "1537457797728444537", name: "message-logs" },
    { id: "1537457798919626752", name: "channel-logs" },
    { id: "1537457800148553758", name: "guild-logs" },
    { id: "1537457801344057480", name: "role-logs" },
    { id: "1537457803143417948", name: "voice-logs" },
    { id: "1537457805517398016", name: "member-logs" },
  ],
  fivem: [
    { id: "1581385719694491869", name: "anticheat-ban" },
    { id: "1581385792591503521", name: "anticheat-warn" },
    { id: "1581385819707678801", name: "anticheat-kick" },
    { id: "1581385880021766175", name: "anticheat-aimbot" },
    { id: "1583410963468656790", name: "anticheat-silentaim" },
  ],
} as const;

type Source = keyof typeof SOURCES;
type DiscordMessage = {
  id: string; content?: string; timestamp?: string;
  author?: { id?: string; username?: string; global_name?: string | null; avatar?: string | null; bot?: boolean };
  embeds?: Array<{ title?: string; description?: string; color?: number; fields?: Array<{ name?: string; value?: string; inline?: boolean }> }>;
  attachments?: Array<{ id?: string; filename?: string; url?: string; content_type?: string }>;
};

export async function GET(request: Request) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.PANEL_ACCESS)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const url = new URL(request.url);
  const source = url.searchParams.get("source") as Source | null;
  if (!source || !(source in SOURCES)) return NextResponse.json({ error: "invalid_source" }, { status: 400 });
  const channelId = url.searchParams.get("channel") || SOURCES[source][0].id;
  const channel = SOURCES[source].find((item) => item.id === channelId);
  if (!channel) return NextResponse.json({ error: "invalid_channel" }, { status: 400 });

  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  const configuredGuild = process.env.DISCORD_GUILD_ID?.trim();
  if (!token) {
    return NextResponse.json({ error: "discord_bot_token_missing" }, { status: 503 });
  }
  if (configuredGuild && configuredGuild !== GUILD_ID) {
    return NextResponse.json({ error: "discord_guild_mismatch" }, { status: 503 });
  }

  const before = url.searchParams.get("before");
  if (before && !/^\\d{15,22}$/.test(before)) return NextResponse.json({ error: "invalid_cursor" }, { status: 400 });
  const endpoint = new URL(`https://discord.com/api/v10/channels/${channel.id}/messages`);
  endpoint.searchParams.set("limit", "50");
  if (before) endpoint.searchParams.set("before", before);

  try {
    const response = await discordApiFetch(endpoint.toString(), {
      headers: { Authorization: `Bot ${token}` },
      cache: "no-store",
    });
    if (response.status === 403) return NextResponse.json({ error: "discord_channel_forbidden", message: "The bot needs View Channel and Read Message History permissions for this channel." }, { status: 502 });
    if (!response.ok) return NextResponse.json({ error: "discord_request_failed", message: `Discord returned HTTP ${response.status}.` }, { status: 502 });
    const raw = await response.json() as DiscordMessage[];
    const messages = raw.map((message) => ({
      id: message.id,
      content: typeof message.content === "string" ? message.content : "",
      timestamp: message.timestamp || null,
      author: {
        id: message.author?.id || "",
        name: message.author?.global_name || message.author?.username || "Unknown",
        bot: message.author?.bot === true,
        avatar: message.author?.id && message.author?.avatar
          ? `https://cdn.discordapp.com/avatars/${message.author.id}/${message.author.avatar}.png?size=64`
          : null,
      },
      embeds: Array.isArray(message.embeds) ? message.embeds.slice(0, 5).map((embed) => ({
        title: embed.title || "",
        description: embed.description || "",
        fields: Array.isArray(embed.fields) ? embed.fields.slice(0, 12).map((field) => ({ name: field.name || "", value: field.value || "" })) : [],
      })) : [],
      attachments: Array.isArray(message.attachments) ? message.attachments.slice(0, 8).map((item) => ({
        filename: item.filename || "Attachment",
        url: item.url || "",
      })) : [],
    }));
    return NextResponse.json({ channel: { id: channel.id, name: channel.name }, messages, hasMore: messages.length === 50 });
  } catch {
    return NextResponse.json({ error: "discord_unavailable", message: "Could not retrieve messages from Discord. Try again shortly." }, { status: 502 });
  }
}
