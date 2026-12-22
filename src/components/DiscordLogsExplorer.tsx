"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Channel = { id: string; name: string };
type Message = {
  id: string; content: string; timestamp: string | null;
  author: { id: string; name: string; bot: boolean; avatar: string | null };
  embeds: Array<{ title: string; description: string; fields: Array<{ name: string; value: string }> }>;
  attachments: Array<{ filename: string; url: string }>;
};

export function DiscordLogsExplorer({ source, channels }: { source: "discord" | "fivem"; channels: Channel[] }) {
  const [channelId, setChannelId] = useState(channels[0]?.id || "");
  const [messages, setMessages] = useState<Message[]>([]);
  const [before, setBefore] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [channelMenuOpen, setChannelMenuOpen] = useState(false);
  const channelMenuRef = useRef<HTMLDivElement>(null);
  const channelTriggerRef = useRef<HTMLButtonElement>(null);

  const load = useCallback(async (cursor?: string, append = false) => {
    if (!channelId) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ source, channel: channelId });
      if (cursor) params.set("before", cursor);
      const response = await fetch(`/api/staff/logs/discord?${params}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        const messages: Record<string, string> = {
          discord_bot_token_missing: "Discord logs are unavailable: DISCORD_BOT_TOKEN is missing from the server environment.",
          discord_channel_forbidden: "The Discord bot needs View Channel and Read Message History access to this channel.",
          discord_guild_mismatch: "The configured Discord server ID does not match the Phoenix RP logging server.",
        };
        throw new Error(messages[data.error] || data.message || data.error || "Could not load Discord logs.");
      }
      const incoming = Array.isArray(data.messages) ? data.messages as Message[] : [];
      setMessages((current) => append ? [...current, ...incoming] : incoming);
      setBefore(incoming.length ? incoming[incoming.length - 1].id : null);
      setHasMore(data.hasMore === true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load Discord logs.");
    } finally {
      setLoading(false);
    }
  }, [channelId, source]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!channelMenuOpen) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!channelMenuRef.current?.contains(event.target as Node)) setChannelMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setChannelMenuOpen(false);
        channelTriggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [channelMenuOpen]);

  const selected = channels.find((channel) => channel.id === channelId);
  return <div className="logs-explorer">
    <section className="card cc-panel">
      <div className="logs-toolbar"><div><p className="section-kicker">{source === "fivem" ? "FiveM server" : "Discord server"}</p>
        <h2 className="card-title" style={{ marginTop: 8 }}>{source === "fivem" ? "FiveM Logs" : "Discord Logs"}</h2>
        <p className="panel-muted">Live channel history from the Phoenix RP Discord server.</p></div>
        <button type="button" className="btn btn-ghost btn-small" disabled={loading} onClick={() => void load()}>Refresh</button>
      </div>
      <div className="cc-field logs-channel-field" style={{ maxWidth: 420, marginTop: 18 }}>
        <span id="logs-channel-label">Log channel</span>
        <div className={`logs-channel-menu${channelMenuOpen ? " is-open" : ""}`} ref={channelMenuRef}>
          <button
            ref={channelTriggerRef}
            type="button"
            className="logs-channel-trigger"
            aria-haspopup="listbox"
            aria-expanded={channelMenuOpen}
            aria-labelledby="logs-channel-label"
            onClick={() => setChannelMenuOpen((open) => !open)}
          >
            <span className="logs-channel-trigger-name">{selected ? `#${selected.name}` : "Select a channel"}</span>
            <svg className="logs-channel-caret" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          {channelMenuOpen ? <div className="logs-channel-popover" role="listbox" aria-labelledby="logs-channel-label">
            {channels.map((channel) => <button
              key={channel.id}
              type="button"
              role="option"
              aria-selected={channel.id === channelId}
              className={`logs-channel-option${channel.id === channelId ? " is-active" : ""}`}
              onClick={() => {
                if (channel.id !== channelId) {
                  setChannelId(channel.id);
                  setMessages([]);
                  setBefore(null);
                  setHasMore(false);
                }
                setChannelMenuOpen(false);
              }}
            >
              <span className="logs-channel-hash">#</span>
              <span>{channel.name}</span>
              {channel.id === channelId ? <span className="logs-channel-check" aria-hidden="true">✓</span> : null}
            </button>)}
          </div> : null}
        </div>
      </div>
      <p className="panel-muted" style={{ marginTop: 10 }}>{selected ? `Showing #${selected.name}` : "Select a channel"} · Newest messages first</p>
      {error ? <p role="alert" className="panel-muted logs-channel-error" style={{ marginTop: 12 }}>{error}</p> : null}
    </section>
    <section className="card cc-panel">
      {loading && !messages.length ? <p className="panel-muted">Loading messages from Discord…</p> : null}
      {!loading && !error && !messages.length ? <p className="panel-muted">No messages found in this channel.</p> : null}
      <div className="logs-discord-list">
        {messages.map((message) => <article className="logs-discord-message" key={message.id}>
          <div className="logs-discord-message-head">
            {message.author.avatar ? <img src={message.author.avatar} alt="" width={36} height={36} /> : <span className="logs-discord-avatar">{message.author.name.slice(0, 1).toUpperCase()}</span>}
            <div><strong>{message.author.name}{message.author.bot ? " · BOT" : ""}</strong><p className="panel-muted">{message.timestamp ? new Date(message.timestamp).toLocaleString() : "Unknown time"} · ID {message.id}</p></div>
          </div>
          {message.content ? <p className="logs-discord-content">{message.content}</p> : null}
          {message.embeds.map((embed, index) => <div className="logs-discord-embed" key={index}>
            {embed.title ? <strong>{embed.title}</strong> : null}
            {embed.description ? <p>{embed.description}</p> : null}
            {embed.fields.map((field, fieldIndex) => <div className="logs-discord-embed-field" key={fieldIndex}><strong>{field.name}</strong><p>{field.value}</p></div>)}
          </div>)}
          {message.attachments.map((attachment, index) => attachment.url ? <a className="logs-discord-attachment" href={attachment.url} target="_blank" rel="noreferrer" key={index}>{attachment.filename}</a> : null)}
        </article>)}
      </div>
      {hasMore ? <div style={{ display: "flex", justifyContent: "center", marginTop: 18 }}>
        <button type="button" className="btn btn-secondary" disabled={loading || !before} onClick={() => before && void load(before, true)}>{loading ? "Loading…" : "Load older messages"}</button>
      </div> : null}
    </section>
  </div>;
}
