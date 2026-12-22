"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Channel = { id: string; name: string };
type RenderNode =
  | { type: "text"; content: string }
  | { type: "container" | "section" | "row"; children: RenderNode[]; accessory?: RenderNode | null }
  | { type: "thumbnail" | "image" | "file" | "link"; url: string; label?: string; description?: string }
  | { type: "separator" };
type Message = {
  id: string; content: string; timestamp: string | null; flags: number;
  author: { id: string; name: string; bot: boolean; avatar: string | null };
  embeds: Array<{ title: string; description: string; fields: Array<{ name: string; value: string }> }>;
  components: RenderNode[];
  attachments: Array<{ filename: string; url: string }>;
};

function ComponentNode({ node }: { node: RenderNode }) {
  if (node.type === "text") return <p className="logs-discord-content logs-v2-text">{node.content}</p>;
  if (node.type === "separator") return <hr className="logs-v2-separator" />;
  if (node.type === "link" || node.type === "file") return <a className="logs-discord-attachment" href={node.url} target="_blank" rel="noreferrer">{node.label || (node.type === "file" ? "Open file" : "Open link")} ↗</a>;
  if (node.type === "thumbnail") return <a className="logs-v2-thumbnail" href={node.url} target="_blank" rel="noreferrer"><img src={node.url} alt={node.description || "Discord attachment"} loading="lazy" /></a>;
  if (node.type === "image") return <a className="logs-v2-image" href={node.url} target="_blank" rel="noreferrer"><img src={node.url} alt={node.description || "Discord media"} loading="lazy" /></a>;
  if (node.type === "section") return <div className="logs-v2-section"><div>{node.children.map((child, index) => <ComponentNode node={child} key={index} />)}</div>{node.accessory ? <ComponentNode node={node.accessory} /> : null}</div>;
  if (node.type === "row") return <div className="logs-v2-row">{node.children.map((child, index) => <ComponentNode node={child} key={index} />)}</div>;
  return <div className="logs-v2-container">{node.children.map((child, index) => <ComponentNode node={child} key={index} />)}</div>;
}

export function DiscordLogsExplorer({ source, channels }: { source: "discord" | "fivem"; channels: Channel[] }) {
  const [channelId, setChannelId] = useState(channels[0]?.id || "");
  const [messages, setMessages] = useState<Message[]>([]);
  const [before, setBefore] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [channelMenuOpen, setChannelMenuOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [search, setSearch] = useState("");
  const [author, setAuthor] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [botsOnly, setBotsOnly] = useState(false);
  const [richOnly, setRichOnly] = useState(false);
  const [attachmentsOnly, setAttachmentsOnly] = useState(false);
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
        const errors: Record<string, string> = {
          discord_bot_token_missing: "Discord logs are unavailable: DISCORD_BOT_TOKEN is missing from the server environment.",
          discord_channel_forbidden: "The Discord bot needs View Channel and Read Message History access to this channel.",
        };
        throw new Error(errors[data.error] || data.message || data.error || "Could not load Discord logs.");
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
      if (event.key === "Escape") { setChannelMenuOpen(false); channelTriggerRef.current?.focus(); }
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => { document.removeEventListener("pointerdown", closeOnOutside); document.removeEventListener("keydown", closeOnEscape); };
  }, [channelMenuOpen]);

  const filteredMessages = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const authorQuery = author.trim().toLocaleLowerCase();
    const from = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const to = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;
    return messages.filter((message) => {
      const body = [message.content, ...message.embeds.flatMap((embed) => [embed.title, embed.description, ...embed.fields.flatMap((field) => [field.name, field.value])]), ...message.components.map((node) => JSON.stringify(node))].join(" ").toLocaleLowerCase();
      const time = message.timestamp ? new Date(message.timestamp).getTime() : NaN;
      if (query && !body.includes(query) && !message.author.name.toLocaleLowerCase().includes(query) && !message.id.includes(query)) return false;
      if (authorQuery && !message.author.name.toLocaleLowerCase().includes(authorQuery) && !message.author.id.includes(authorQuery)) return false;
      if (botsOnly && !message.author.bot) return false;
      if (richOnly && !message.embeds.length && !message.components.length) return false;
      if (attachmentsOnly && !message.attachments.length) return false;
      if (from !== null && (!Number.isFinite(time) || time < from)) return false;
      if (to !== null && (!Number.isFinite(time) || time > to)) return false;
      return true;
    });
  }, [messages, search, author, dateFrom, dateTo, botsOnly, richOnly, attachmentsOnly]);

  const resetFilters = () => { setSearch(""); setAuthor(""); setDateFrom(""); setDateTo(""); setBotsOnly(false); setRichOnly(false); setAttachmentsOnly(false); };
  const selected = channels.find((channel) => channel.id === channelId);
  const activeFilterCount = [search, author, dateFrom, dateTo, botsOnly, richOnly, attachmentsOnly].filter(Boolean).length;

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
          <button ref={channelTriggerRef} type="button" className="logs-channel-trigger" aria-haspopup="listbox" aria-expanded={channelMenuOpen} aria-labelledby="logs-channel-label" onClick={() => setChannelMenuOpen((open) => !open)}>
            <span className="logs-channel-trigger-name">{selected ? `#${selected.name}` : "Select a channel"}</span>
            <svg className="logs-channel-caret" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          {channelMenuOpen ? <div className="logs-channel-popover" role="listbox" aria-labelledby="logs-channel-label">{channels.map((channel) => <button key={channel.id} type="button" role="option" aria-selected={channel.id === channelId} className={`logs-channel-option${channel.id === channelId ? " is-active" : ""}`} onClick={() => { if (channel.id !== channelId) { setChannelId(channel.id); setMessages([]); setBefore(null); setHasMore(false); } setChannelMenuOpen(false); }}>
            <span className="logs-channel-hash">#</span><span>{channel.name}</span>{channel.id === channelId ? <span className="logs-channel-check" aria-hidden="true">✓</span> : null}
          </button>)}</div> : null}
        </div>
      </div>
      <p className="panel-muted" style={{ marginTop: 10 }}>{selected ? `Showing #${selected.name}` : "Select a channel"} · Newest messages first</p>
      {error ? <p role="alert" className="panel-muted logs-channel-error" style={{ marginTop: 12 }}>{error}</p> : null}
    </section>

    <section className="card cc-panel logs-filter-panel">
      <div className="logs-filter-heading"><div><p className="section-kicker">Refine results</p><h3>Advanced filters</h3><p className="panel-muted">Search the messages currently loaded from this channel.</p></div>
        <div className="logs-filter-actions"><span className="logs-filter-count">{filteredMessages.length} / {messages.length}</span><button type="button" className="btn btn-ghost btn-small" onClick={() => setFiltersOpen((open) => !open)}>{filtersOpen ? "Collapse" : "Expand"} filters</button></div>
      </div>
      {filtersOpen ? <>
        <div className="logs-filter-grid">
          <label className="logs-filter-control logs-filter-wide"><span>Keyword or message ID</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search content, embed text, component text…" /></label>
          <label className="logs-filter-control"><span>Author name or Discord ID</span><input value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="Cortex or user ID" /></label>
          <label className="logs-filter-control"><span>From date</span><input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /></label>
          <label className="logs-filter-control"><span>To date</span><input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label>
        </div>
        <div className="logs-filter-toggles">
          <label><input type="checkbox" checked={botsOnly} onChange={(event) => setBotsOnly(event.target.checked)} /> Bots only</label>
          <label><input type="checkbox" checked={richOnly} onChange={(event) => setRichOnly(event.target.checked)} /> Embeds / Components V2</label>
          <label><input type="checkbox" checked={attachmentsOnly} onChange={(event) => setAttachmentsOnly(event.target.checked)} /> Has attachments</label>
          <button type="button" className="btn btn-ghost btn-small" disabled={!activeFilterCount} onClick={resetFilters}>Clear filters</button>
        </div>
      </> : null}
    </section>

    <section className="card cc-panel">
      {loading && !messages.length ? <p className="panel-muted">Loading messages from Discord…</p> : null}
      {!loading && !error && !filteredMessages.length ? <p className="panel-muted">{messages.length ? "No messages match these filters." : "No messages found in this channel."}</p> : null}
      <div className="logs-discord-list">
        {filteredMessages.map((message) => <article className="logs-discord-message" key={message.id}>
          <div className="logs-discord-message-head">
            {message.author.avatar ? <img src={message.author.avatar} alt="" width={36} height={36} /> : <span className="logs-discord-avatar">{message.author.name.slice(0, 1).toUpperCase()}</span>}
            <div><strong>{message.author.name}{message.author.bot ? " · BOT" : ""}</strong><p className="panel-muted">{message.timestamp ? new Date(message.timestamp).toLocaleString() : "Unknown time"} · ID {message.id}{(message.flags & 32768) !== 0 ? " · Components V2" : ""}</p></div>
          </div>
          {message.content ? <p className="logs-discord-content">{message.content}</p> : null}
          {message.components.map((node, index) => <ComponentNode node={node} key={index} />)}
          {message.embeds.map((embed, index) => <div className="logs-discord-embed" key={index}>{embed.title ? <strong>{embed.title}</strong> : null}{embed.description ? <p>{embed.description}</p> : null}{embed.fields.map((field, fieldIndex) => <div className="logs-discord-embed-field" key={fieldIndex}><strong>{field.name}</strong><p>{field.value}</p></div>)}</div>)}
          {message.attachments.map((attachment, index) => attachment.url ? <a className="logs-discord-attachment" href={attachment.url} target="_blank" rel="noreferrer" key={index}>{attachment.filename}</a> : null)}
        </article>)}
      </div>
      {hasMore ? <div style={{ display: "flex", justifyContent: "center", marginTop: 18 }}><button type="button" className="btn btn-secondary" disabled={loading || !before} onClick={() => before && void load(before, true)}>{loading ? "Loading…" : "Load older messages"}</button></div> : null}
    </section>
  </div>;
}
