export type LogRow = {
  id: string;
  discord_id: string | null;
  username: string | null;
  action: string;
  page: string | null;
  user_agent: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};

export type LogFilters = {
  q: string;
  category: string;
  action: string;
  user: string;
  from: string;
  to: string;
  sort?: "newest" | "oldest";
};

const UI_PREFIXES = new Set(["header", "mobile", "nav", "profile", "ui", "install", "theme"]);

export function categoryForAction(action: string) {
  const prefix = action.split(".")[0] || "other";
  if (UI_PREFIXES.has(prefix)) return "ui";
  return prefix;
}

export function filterLogRows(rows: LogRow[], filters: LogFilters) {
  const q = filters.q.trim().toLowerCase();
  const from = filters.from ? new Date(filters.from).getTime() : null;
  const to = filters.to ? new Date(filters.to).getTime() : null;

  const filtered = rows.filter((row) => {
    if (filters.category !== "all" && categoryForAction(row.action) !== filters.category) return false;
    if (filters.action !== "all" && row.action !== filters.action) return false;
    if (filters.user !== "all" && row.discord_id !== filters.user) return false;
    const time = new Date(row.created_at).getTime();
    if (from !== null && !Number.isNaN(from) && time < from) return false;
    if (to !== null && !Number.isNaN(to) && time > to) return false;
    if (q) {
      const haystack = [row.action, row.username || "", row.discord_id || "", row.page || "", row.user_agent || "", JSON.stringify(row.details || {})].join(" ").toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    const diff = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    return filters.sort === "oldest" ? -diff : diff;
  });
}

export function countBy(rows: LogRow[], key: "action" | "category") {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    const value = key === "action" ? row.action : categoryForAction(row.action);
    counts[value] = (counts[value] ?? 0) + 1;
  }
  return counts;
}
