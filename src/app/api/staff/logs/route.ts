import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { PERMISSIONS } from "@/lib/staff/constants";
import { categoryForAction, countBy, filterLogRows, type LogRow } from "@/lib/logs";

export async function GET(req: Request) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.PANEL_ACCESS)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 160);
  const action = (url.searchParams.get("action") || "all").trim().slice(0, 160);
  const category = (url.searchParams.get("category") || "all").trim().slice(0, 60);
  const discordId = (url.searchParams.get("discordId") || "all").trim().slice(0, 40);
  const from = (url.searchParams.get("from") || "").trim();
  const to = (url.searchParams.get("to") || "").trim();
  const sort = url.searchParams.get("sort") === "oldest" ? "oldest" : "newest";
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || "2000") || 2000, 1), 5000);

  const query = db
    .from("audit_logs")
    .select("id,discord_id,username,action,page,user_agent,details,created_at")
    .order("created_at", { ascending: sort === "oldest" })
    .limit(limit);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const rows = ((data ?? []) as unknown as LogRow[]).map((row) => ({
    ...row,
    details: row.details && typeof row.details === "object" ? row.details : {},
  }));
  const logs = filterLogRows(rows, { q, action, category, user: discordId, from, to, sort });
  const actions = Array.from(new Set(rows.map((row) => row.action))).sort();
  const categories = Array.from(new Set(rows.map((row) => categoryForAction(row.action)))).sort();
  const counts = { actions: countBy(rows, "action"), categories: countBy(rows, "category") };

  return NextResponse.json({ logs, actions, categories, counts, isOwner: isOwner(session.userId) });
}
