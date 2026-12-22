"use client";

import { useCallback, useEffect, useState } from "react";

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

  const load = useCallback(async (cursor?: string, append = false) => {
    if (!channelId) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ source, channel: channelId });
      if (cursor) params.set("before", cursor);
      const response = await fetch(`/api/staff/logs/discord?${params}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || "Could not load Discord logs.");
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

  const selected = channels.find((channel) => channel.id === channelId);
  return <div className="logs-explorer">
    <section className="card cc-panel">
      <div className="logs-toolbar"><div><p className="section-kicker">{source === "fivem" ? "FiveM server" : "Discord server"}</p>
        <h2 className="card-title" style={{ marginTop: 8 }}>{source === "fivem" ? "FiveM Logs" : "Discord Logs"}</h2>
        <p className="panel-muted">Live channel history from the Phoenix RP Discord server.</p></div>
        <button type="button" className="btn btn-ghost btn-small" disabled={loading} onClick={() => void load()}>Refresh</button>
      </div>
      <label className="cc-field" style={{ maxWidth: 420, marginTop: 18 }}><span>Log channel</span>
        <select className="cc-input" value={channelId} onChange={(event) => { setChannelId(event.target.value); setMessages([]); setBefore(null); }}>
          {channels.map((channel) => <option key={channel.id} value={channel.id}>#{channel.name}</option>)}
        </select>
      </label>
      <p className="panel-muted" style={{ marginTop: 10 }}>{selected ? `Showing #${selected.name}` : "Select a channel"} · Newest messages first</p>
      {error ? <p role="alert" className="panel-muted" style={{ marginTop: 12 }}>{error}</p> : null}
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
