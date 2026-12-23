import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { ALL_PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";

async function authorizeFullAccess() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  return !!session && ALL_PERMISSIONS.every((permission) => access?.permissions.includes(permission));
}

export async function GET() {
  if (!(await authorizeFullAccess())) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await db.from("rate_limit_events")
    .select("id,source,route,actor_discord_id,actor_username,identity_kind,window_started_at,window_seconds,request_limit,blocked_count,blocked_at,environment")
    .gte("blocked_at", since)
    .order("blocked_at", { ascending: false })
    .limit(500);
  if (error) return NextResponse.json({ error: "rate_limit_query_failed" }, { status: 500 });

  const events = data ?? [];
  const now = Date.now();
  const lastHour = events.filter((event) => now - new Date(event.blocked_at).getTime() <= 60 * 60 * 1000).length;
  const uniqueRoutes = new Set(events.map((event) => event.route)).size;
  return NextResponse.json({
    events,
    stats: { lastHour, lastSevenDays: events.length, routes: uniqueRoutes },
    scope: "Only rate-limit blocks explicitly instrumented by the application are shown. This center is not a complete edge/CDN or infrastructure rate-limit feed.",
  }, { headers: { "Cache-Control": "no-store" } });
}
