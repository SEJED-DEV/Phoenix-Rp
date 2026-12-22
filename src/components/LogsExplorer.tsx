"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { clientLog } from "@/lib/client-log";
import { categoryForAction, filterLogRows, labelForAction, summarizeDetails, type LogFilters, type LogRow } from "@/lib/logs";

export { categoryForAction, filterLogRows };
export type { LogFilters, LogRow };

const defaultFilters: LogFilters = {
  q: "",
  category: "all",
  action: "all",
  user: "all",
  from: "",
  to: "",
  sort: "newest",
};

type Props = {
  initialRows: LogRow[];
  initialActions: string[];
  initialCategories: string[];
  initialCounts: { actions: Record<string, number>; categories: Record<string, number> };
  isOwner: boolean;
};

function csvValue(value: unknown) {
  const text = value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function LogsExplorer({ initialRows, initialActions, initialCategories, initialCounts, isOwner }: Props) {
  const [rows, setRows] = useState<LogRow[]>(initialRows);
  const [actions, setActions] = useState<string[]>(initialActions);
  const [categories, setCategories] = useState<string[]>(initialCategories);
  const [counts, setCounts] = useState(initialCounts);
  const [filters, setFilters] = useState<LogFilters>(defaultFilters);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<string>("all");

  useEffect(() => {
    const memberId = new URLSearchParams(window.location.search).get("user");
    if (memberId && /^\\d{15,22}$/.test(memberId)) {
      setSelectedUser(memberId);
      setFilters((current) => ({ ...current, user: memberId }));
    }
  }, []);

  const users = useMemo(() => Array.from(new Set(rows.map((row) => row.discord_id).filter(Boolean))) as string[], [rows]);
  const visible = useMemo(() => filterLogRows(rows, filters), [rows, filters]);
  const perUser = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number; last: string }>();
    for (const row of rows) {
      const id = row.discord_id || "system";
      const cur = map.get(id) ?? { id, name: row.username || (row.discord_id ? row.discord_id : "System / anonymous"), count: 0, last: row.created_at };
      cur.count += 1;
      if (!cur.name && row.username) cur.name = row.username;
      if (row.created_at > cur.last) cur.last = row.created_at;
      map.set(id, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [rows]);
  const userVisible = useMemo(() => selectedUser === "all" ? visible : visible.filter((r) => (r.discord_id || "system") === selectedUser), [visible, selectedUser]);

  function update<K extends keyof LogFilters>(key: K, value: LogFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  async function refresh() {
    setBusy(true); setMsg(null);
    void clientLog("staff.logs.refresh", {});
    try {
      const params = new URLSearchParams({ limit: "2000" });
      const res = await fetch(`/api/staff/logs?${params}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({} as Partial<Props & { error?: string }>));
      if (!res.ok) { setMsg(data.error || "Could not refresh logs."); return; }
      if (data.logs) setRows(data.logs);
      if (data.actions) setActions(data.actions);
      if (data.categories) setCategories(data.categories);
      if (data.counts) setCounts(data.counts);
      setMsg(`Refreshed ${data.logs?.length ?? 0} log entries.`);
    } finally {
      setBusy(false);
    }
  }

  function download(format: "csv" | "json") {
    void clientLog("staff.logs.export", { format, count: userVisible.length });
    const blob = format === "json"
      ? new Blob([JSON.stringify(userVisible, null, 2)], { type: "application/json" })
      : new Blob([
        ["id", "created_at", "category", "action", "user", "discord_id", "page", "user_agent", "details"].join(",") + "\n" +
        userVisible.map((row) => [
          csvValue(row.id), csvValue(row.created_at), csvValue(categoryForAction(row.action)), csvValue(row.action),
          csvValue(row.username), csvValue(row.discord_id), csvValue(row.page), csvValue(row.user_agent), csvValue(row.details),
        ].join(",")).join("\n"),
      ], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `phoenix-logs-${new Date().toISOString().slice(0, 10)}.${format}`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const total = rows.length;
  const topActions = Object.entries(counts.actions).sort((a, b) => b[1] - a[1]).slice(0, 6);

  return (
    <div className="logs-explorer">
      <section className="card cc-panel">
        <div className="logs-toolbar">
          <div>
            <p className="section-kicker">Audit</p>
            <h2 className="card-title" style={{ marginTop: 8 }}>All activity logs</h2>
            <p className="panel-muted">{userVisible.length} shown of {total} loaded · {Object.keys(counts.categories).length} categories · {Object.keys(counts.actions).length} log types</p>
          </div>
          <div className="logs-toolbar-actions">
            <button type="button" className="btn btn-ghost btn-small" onClick={() => void refresh()} disabled={busy}>{busy ? "Refreshing..." : "Refresh"}</button>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => download("csv")} disabled={!userVisible.length}>CSV</button>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => download("json")} disabled={!userVisible.length}>JSON</button>
          </div>
        </div>

        <div className="logs-summary">
          {topActions.map(([action, count]) => (
            <button type="button" key={action} className="logs-summary-chip" onClick={() => { update("action", action); void clientLog("staff.logs.filter.action", { action }); }}>
              <span className="logs-summary-chip-main">
                <span className="logs-summary-label">{labelForAction(action)}</span>
                
              </span>
              <strong>{count}</strong>
            </button>
          ))}
        </div>

        <div style={{ marginTop: 16 }}>
          <p className="section-kicker">Per user</p>
          <div className="logs-user-grid" style={{ marginTop: 10 }}>
            <button type="button" className={`logs-user-chip ${selectedUser === "all" ? "is-active" : ""}`} onClick={() => { setSelectedUser("all"); update("user", "all"); }}>
              <span>All users</span><strong>{rows.length}</strong>
            </button>
            {perUser.slice(0, 12).map((u) => (
              <button type="button" key={u.id} className={`logs-user-chip ${selectedUser === u.id ? "is-active" : ""}`} onClick={() => { setSelectedUser(u.id); update("user", u.id === "system" ? "all" : u.id); }}>
                <span className="logs-user-name">{u.name}</span>
                <span className="logs-user-meta">{u.id === "system" ? "no discord id" : u.id}</span>
                <strong>{u.count}</strong>
              </button>
            ))}
          </div>
        </div>

        <div className="logs-filters">
          <label className="cc-field">
            <span>Search everything</span>
            <input className="cc-input" value={filters.q} onChange={(e) => update("q", e.target.value)} placeholder="Action, user, page, details..." />
          </label>
          <label className="cc-field">
            <span>Category</span>
            <select className="cc-input" value={filters.category} onChange={(e) => update("category", e.target.value)}>
              <option value="all">All categories</option>
              {categories.map((category) => <option key={category} value={category}>{category} ({counts.categories[category] ?? 0})</option>)}
            </select>
          </label>
          <label className="cc-field">
            <span>Log type</span>
            <select className="cc-input" value={filters.action} onChange={(e) => update("action", e.target.value)}>
              <option value="all">All log types</option>
              {actions.map((action) => <option key={action} value={action}>{labelForAction(action)}</option>)}
            </select>
          </label>
          <label className="cc-field">
            <span>User</span>
            <select className="cc-input" value={filters.user} onChange={(e) => { setSelectedUser(e.target.value); update("user", e.target.value); }}>
              <option value="all">All users</option>
              {users.map((user) => <option key={user} value={user}>{user}</option>)}
            </select>
          </label>
          <label className="cc-field">
            <span>From</span>
            <input className="cc-input" type="datetime-local" value={filters.from} onChange={(e) => update("from", e.target.value)} />
          </label>
          <label className="cc-field">
            <span>To</span>
            <input className="cc-input" type="datetime-local" value={filters.to} onChange={(e) => update("to", e.target.value)} />
          </label>
          <label className="cc-field">
            <span>Sort</span>
            <select className="cc-input" value={filters.sort} onChange={(e) => update("sort", e.target.value as "newest" | "oldest")}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
          <button type="button" className="btn btn-ghost btn-small logs-clear" onClick={() => { setFilters(defaultFilters); setSelectedUser("all"); void clientLog("staff.logs.filter.clear", {}); }}>Clear filters</button>
        </div>
        {msg ? <p className="panel-muted" style={{ marginTop: 12 }}>{msg}</p> : null}
      </section>

      <section className="card cc-panel">
        <div className="logs-table-wrap">
          <table className="logs-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Log type</th>
                <th>Category</th>
                <th>User</th>
                <th>Page</th>
                <th aria-label="Details" />
              </tr>
            </thead>
            <tbody>
              {userVisible.map((row) => (
                <FragmentRow key={row.id} row={row} expanded={expanded === row.id} onToggle={() => { const next = expanded === row.id ? null : row.id; setExpanded(next); void clientLog("staff.logs.row.expand", { id: row.id, open: !!next }); }} />
              ))}
              {!userVisible.length ? <tr><td colSpan={6} className="logs-empty">No logs match these filters.</td></tr> : null}
            </tbody>
          </table>
        </div>
        {isOwner ? <p className="panel-muted" style={{ marginTop: 12 }}>Owner view: all audit events and export tools are available.</p> : null}
      </section>
    </div>
  );
}

function FragmentRow({ row, expanded, onToggle }: { row: LogRow; expanded: boolean; onToggle: () => void }) {
  return (
    <>
      <tr className="logs-row">
        <td>{new Date(row.created_at).toLocaleString()}</td>
        <td>
          <div className="logs-action">{labelForAction(row.action)}</div>
          {summarizeDetails(row.details) ? <div className="logs-action-summary">{summarizeDetails(row.details)}</div> : null}
        </td>
        <td><span className="logs-category">{categoryForAction(row.action)}</span></td>
        <td>
          <div className="logs-user-main">{row.username || (row.discord_id ? "Discord member" : "System")}</div>
          <div className="logs-user-sub">{row.discord_id || "No Discord ID"}</div>
        </td>
        <td>{row.page || "—"}</td>
        <td><button type="button" className="btn btn-ghost btn-small" onClick={onToggle} aria-expanded={expanded}>{expanded ? "Hide" : "Details"}</button></td>
      </tr>
      {expanded ? (
        <tr className="logs-detail-row">
          <td colSpan={6}>
            <div className="logs-detail">
              <div><span>Discord ID</span><code>{row.discord_id || "—"}</code></div>
              <div><span>User agent</span><code>{row.user_agent || "—"}</code></div>
              <div><span>Details</span><pre>{JSON.stringify(Object.fromEntries(Object.entries(row.details ?? {}).map(([key, value]) => [key.replace(/[_-]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()), value])), null, 2)}</pre></div>
              {row.action.startsWith("application.") && typeof row.details?.submissionId === "string" && typeof row.details?.slug === "string" ? <div><span>Application</span><Link className="btn btn-secondary btn-small" href={`/staff/applications/${encodeURIComponent(row.details.slug)}/submissions/${encodeURIComponent(row.details.submissionId)}`}>Open submitted application</Link></div> : null}
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}
