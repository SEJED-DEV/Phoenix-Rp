export type LogRow = {
  id: string;
  discord_id: string | null;
  username: string | null;
  action: string;
  details: Record<string, unknown> | null;
  page: string | null;
  user_agent: string | null;
  created_at: string;
};

export type LogFilters = {
  q: string;
  category: string;
  action: string;
  user: string;
  from: string;
  to: string;
  sort: "newest" | "oldest";
};

export function categoryForAction(action: string) {
  return action.split(".")[0] || "other";
}

const ACTION_LABELS: Record<string, string> = {
  "page.view": "Viewed a page",
  "nav.click": "Clicked navigation",
  "header.account.toggle": "Opened account menu",
  "auth.login.start": "Started Discord login",
  "auth.login.complete": "Signed in",
  "auth.logout": "Signed out",
  "staff.site-customization.update": "Updated site settings",
  "staff.role.create": "Created a role",
  "staff.role.update": "Updated a role",
  "staff.role.delete": "Deleted a role",
  "staff.role.import-discord": "Imported Discord roles",
  "staff.role.reorder": "Reordered roles",
  "diag.insert": "Diagnostic test",
  "diag.client": "Client diagnostic",
};

export function labelForAction(action: string) {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  const parts = action.split(".").filter(Boolean);
  if (!parts.length) return action;
  const tail = parts.slice(1).join(" ").replace(/[-_]/g, " ").trim();
  const head = parts[0].replace(/[-_]/g, " ");
  const text = (tail ? `${head}: ${tail}` : head).toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function summarizeDetails(details: Record<string, unknown> | null | undefined) {
  if (!details || typeof details !== "object") return "";
  const entries = Object.entries(details).filter(([, v]) => v !== null && v !== undefined && v !== "");
  if (!entries.length) return "";
  return entries
    .slice(0, 4)
    .map(([k, v]) => {
      const key = k.replace(/[_-]/g, " ");
      const value = typeof v === "boolean" ? (v ? "yes" : "no") : typeof v === "object" ? JSON.stringify(v) : String(v);
      return `${key}: ${value}`;
    })
    .join(" · ");
}

export function countBy(rows: LogRow[], field: "action" | "category") {
  const out: Record<string, number> = {};
  for (const row of rows) {
    const key = field === "category" ? categoryForAction(row.action) : row.action;
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
}


export function parseLogTime(value: string) {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

export function filterLogRows(rows: LogRow[], filters: LogFilters) {
  const q = filters.q.trim().toLowerCase();
  const from = filters.from ? parseLogTime(filters.from) : null;
  const to = filters.to ? parseLogTime(filters.to) : null;
  const filtered = rows.filter((row) => {
    const time = parseLogTime(row.created_at);
    if (from !== null && (time === null || time < from)) return false;
    if (to !== null && (time === null || time > to)) return false;
    if (filters.category !== "all" && categoryForAction(row.action) !== filters.category) return false;
    if (filters.action !== "all" && row.action !== filters.action) return false;
    if (filters.user !== "all" && (row.discord_id || "") !== filters.user) return false;
    if (!q) return true;
    const haystack = [
      row.action,
      labelForAction(row.action),
      row.username || "",
      row.discord_id || "",
      row.page || "",
      row.user_agent || "",
      summarizeDetails(row.details),
      JSON.stringify(row.details ?? {}),
    ].join(" ").toLowerCase();
    return haystack.includes(q);
  });
  return filtered.sort((a, b) => {
    const diff = (parseLogTime(a.created_at) ?? 0) - (parseLogTime(b.created_at) ?? 0);
    return filters.sort === "oldest" ? diff : -diff;
  });
}
