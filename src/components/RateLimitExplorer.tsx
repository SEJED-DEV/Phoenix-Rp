"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type RateLimitEvent = {
  id: string;
  source: string;
  route: string;
  actor_discord_id: string | null;
  actor_username: string | null;
  identity_kind: "user" | "visitor";
  window_started_at: string;
  window_seconds: number;
  request_limit: number;
  blocked_count: number;
  blocked_at: string;
  environment: string;
};

function timestamp(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown time" : `${date.toISOString().replace("T", " ").slice(0, 19)} UTC`;
}

export function RateLimitExplorer({ initialEvents }: { initialEvents: RateLimitEvent[] }) {
  const [events, setEvents] = useState(initialEvents);
  const [filter, setFilter] = useState<"all" | "users" | "visitors">("all");
  const [notice, setNotice] = useState("");
  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/staff/rate-limits", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const payload = await response.json();
      setEvents(Array.isArray(payload.events) ? payload.events : []);
      setNotice("Rate-limit activity refreshed.");
    } catch {
      setNotice("Unable to refresh rate-limit activity.");
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => void refresh(), 30000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const visible = useMemo(() => events.filter((event) =>
    filter === "all" || (filter === "users" ? event.identity_kind === "user" : event.identity_kind === "visitor")
  ), [events, filter]);
  const userEvents = events.filter((event) => event.identity_kind === "user").length;
  const visitorEvents = events.length - userEvents;
  const lastHour = events.filter((event) => Date.now() - new Date(event.blocked_at).getTime() <= 3600000).length;

  return (
    <section className="error-center">
      <div className="error-center-toolbar">
        <div className="error-center-stats">
          <div><span>BLOCKED WINDOWS · 7 DAYS</span><strong>{events.length}</strong></div>
          <div><span>LAST HOUR</span><strong>{lastHour}</strong></div>
          <div><span>VISITOR / USER</span><strong>{visitorEvents} / {userEvents}</strong></div>
        </div>
        <div className="error-center-toolbar-actions"><button className="error-refresh" type="button" onClick={() => void refresh()}>↻ Refresh</button></div>
      </div>
      <p className="error-diagnostic-hint">This center shows application-side rate-limit blocks that Phoenix explicitly records. It does not include Cloudflare, reverse-proxy, hosting-provider, or uninstrumented endpoint limits.</p>
      <div className="error-filter-row" role="group" aria-label="Filter rate-limit events">
        {(["all", "users", "visitors"] as const).map((value) => <button key={value} type="button" className={filter === value ? "is-active" : ""} onClick={() => setFilter(value)}>{value === "all" ? "All activity" : value === "users" ? "Signed-in users" : "Visitors"}</button>)}
      </div>
      {notice ? <p className="error-center-notice" role="status">{notice}</p> : null}
      <div className="error-incident-list">
        {visible.map((event) => <article className="error-incident-card" key={event.id}>
          <div className="error-incident-top"><span className="error-severity severity-warning">RATE LIMITED</span><span className="error-incident-time">{timestamp(event.blocked_at)}</span></div>
          <h2>{event.route}</h2>
          <p className="error-incident-route"><code>{event.source}</code><span>·</span>{event.environment}</p>
          <div className="error-incident-meta">
            <span>{event.actor_username || (event.actor_discord_id ? `Discord ${event.actor_discord_id}` : event.identity_kind === "visitor" ? "Anonymous visitor" : "Signed-in user")}</span>
            <span>{event.request_limit} requests / {event.window_seconds}s limit · {event.blocked_count} blocked</span>
            <span>{event.identity_kind === "user" ? "Authenticated" : "Visitor bucket"}</span>
          </div>
          <p className="error-center-notice">Window began {timestamp(event.window_started_at)}.</p>
        </article>)}
        {visible.length === 0 ? <div className="error-center-empty"><strong>No rate-limit events in this view.</strong><span>Newly instrumented application-side blocks will appear here.</span></div> : null}
      </div>
    </section>
  );
}
