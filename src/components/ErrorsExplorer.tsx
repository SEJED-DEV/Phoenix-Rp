"use client";

import { useCallback, useEffect, useState } from "react";

type Incident = {
  id: string;
  source: string;
  severity: "warning" | "error" | "fatal";
  message: string;
  stack: string;
  route: string;
  actor_discord_id: string | null;
  actor_username: string | null;
  environment: string;
  user_agent?: string;
  metadata?: Record<string, unknown> | null;
  occurrences: number;
  first_seen_at: string;
  last_seen_at: string;
  created_at: string;
  resolved_at: string | null;
  resolution_note?: string | null;
};

function formatTimestamp(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown time" : `${date.toISOString().replace("T", " ").slice(0, 19)} UTC`;
}

export function ErrorsExplorer({ initialIncidents }: { initialIncidents: Incident[] }) {
  const [incidents, setIncidents] = useState(initialIncidents);
  const [filter, setFilter] = useState<"all" | "open" | "fatal">("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [copyingAll, setCopyingAll] = useState(false);
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/staff/errors", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not refresh incidents.");
      const payload = await response.json();
      setIncidents(Array.isArray(payload.incidents) ? payload.incidents : []);
      setNotice("Incident list refreshed.");
    } catch {
      setNotice("Unable to refresh the incident list.");
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => void refresh(), 30000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const copyReport = async (incident: Incident) => {
    setBusy(incident.id);
    setNotice("");
    try {
      const response = await fetch(`/api/staff/errors/${encodeURIComponent(incident.id)}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not prepare the incident report.");
      const payload = await response.json();
      await navigator.clipboard.writeText(JSON.stringify(payload.report, null, 2));
      setNotice(`Incident report copied: ${incident.id}`);
    } catch {
      setNotice("Could not copy the report. Check clipboard permissions and try again.");
    } finally {
      setBusy(null);
    }
  };

  const copyAllIncidents = async () => {
    setCopyingAll(true);
    setNotice("");
    try {
      const response = await fetch("/api/staff/errors?all=1", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not export all incidents.");
      const payload = await response.json();
      const report = {
        product: "Phoenix RP",
        reportType: "complete_incident_export",
        exportedAt: payload.exportedAt,
        total: payload.total,
        incidents: payload.incidents,
      };
      await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
      setNotice(`Copied all ${payload.total} incidents to clipboard.`);
    } catch {
      setNotice("Could not copy all incidents. Check clipboard permissions or whether the export exceeded its safety limit.");
    } finally {
      setCopyingAll(false);
    }
  };

  const visible = incidents.filter((incident) =>
    filter === "all" ? true : filter === "open" ? !incident.resolved_at : incident.severity === "fatal"
  );
  const openCount = incidents.filter((incident) => !incident.resolved_at).length;
  const fatalCount = incidents.filter((incident) => incident.severity === "fatal").length;

  return (
    <section className="error-center">
      <div className="error-center-toolbar">
        <div className="error-center-stats">
          <div><span>RECORDED INCIDENTS</span><strong>{incidents.length}</strong></div>
          <div><span>UNRESOLVED</span><strong>{openCount}</strong></div>
          <div><span>FATAL</span><strong>{fatalCount}</strong></div>
        </div>
        <div className="error-center-toolbar-actions">
          <button className="error-refresh" type="button" onClick={() => void copyAllIncidents()} disabled={copyingAll}>
            {copyingAll ? "Preparing export…" : "Copy all incidents"}
          </button>
          <button className="error-refresh" type="button" onClick={() => void refresh()}>↻ Refresh</button>
        </div>
      </div>

      <div className="error-filter-row" role="group" aria-label="Filter incidents">
        {(["all", "open", "fatal"] as const).map((value) => (
          <button key={value} type="button" className={filter === value ? "is-active" : ""} onClick={() => setFilter(value)}>
            {value === "all" ? "All incidents" : value === "open" ? "Unresolved" : "Fatal only"}
          </button>
        ))}
      </div>

      {notice ? <p className="error-center-notice" role="status">{notice}</p> : null}

      <div className="error-incident-list">
        {visible.map((incident) => (
          <article className="error-incident-card" key={incident.id}>
            <div className="error-incident-top">
              <span className={`error-severity severity-${incident.severity}`}>{incident.severity}</span>
              <span className="error-incident-time">{formatTimestamp(incident.last_seen_at)}</span>
              <span className={`error-state ${incident.resolved_at ? "is-resolved" : "is-open"}`}>{incident.resolved_at ? "Resolved" : "Unresolved"}</span>
            </div>
            <h2>{incident.message}</h2>
            {incident.resolved_at && incident.resolution_note ? <p className="error-diagnostic-hint"><strong>Resolution note:</strong> {incident.resolution_note}</p> : null}
            {incident.message.includes("Minified React error #418") ? (
              <p className="error-diagnostic-hint">Hydration mismatch: compare the server-rendered HTML with the browser's first render. Check locale/time-zone formatting, browser-only values, theme state, and service-worker or cached asset versions.</p>
            ) : null}
            <p className="error-incident-route"><code>{incident.route || "/"}</code><span>·</span>{incident.source}<span>·</span>{incident.environment}</p>
            <div className="error-incident-meta">
              <span>{incident.actor_username || (incident.actor_discord_id ? `Discord ${incident.actor_discord_id}` : "Anonymous visitor")}</span>
              <span>{incident.occurrences} occurrence{incident.occurrences === 1 ? "" : "s"}</span>
              <span>First seen {formatTimestamp(incident.first_seen_at)}</span>
            </div>
            <details className="error-stack-details">
              <summary>Technical details</summary>
              <pre>{incident.stack || "No stack trace was provided."}</pre>
            </details>
            <details className="error-stack-details">
              <summary>Environment & diagnostic metadata</summary>
              <pre>{JSON.stringify({
                environment: incident.environment,
                userAgent: incident.user_agent || "Not recorded",
                metadata: incident.metadata ?? {},
              }, null, 2)}</pre>
            </details>
            <div className="error-incident-actions">
              <button type="button" onClick={() => void copyReport(incident)} disabled={busy === incident.id}>
                {busy === incident.id ? "Preparing report…" : "Copy incident + 60s activity"}
              </button>
              <span>Includes the recorded actions immediately before this incident.</span>
            </div>
          </article>
        ))}
        {visible.length === 0 ? <div className="error-center-empty"><strong>No incidents in this view.</strong><span>Captured browser and server-rendering errors will appear here automatically.</span></div> : null}
      </div>
    </section>
  );
}
