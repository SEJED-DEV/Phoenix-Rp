import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { ALL_PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";

async function authorizeFullAccess() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const allowed = !!session && ALL_PERMISSIONS.every((permission) => access?.permissions.includes(permission));
  return allowed ? { session } : null;
}

export async function GET(request: Request) {
  const auth = await authorizeFullAccess();
  if (!auth) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const url = new URL(request.url);
  const exportAll = url.searchParams.get("all") === "1";
  const quietPeriodCutoff = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
  const { error: autoResolveError } = await db.from("error_incidents").update({
    resolved_at: new Date().toISOString(),
    resolution_note: "Automatically resolved: no new occurrence was recorded for 48 hours after the last observed occurrence. This inactivity-based closure does not confirm that the underlying cause was fixed.",
  }).is("resolved_at", null).lte("last_seen_at", quietPeriodCutoff);
  if (autoResolveError) console.error("[error-center] Could not auto-resolve quiet incidents", autoResolveError);
  const columns = "id,source,severity,message,stack,route,actor_discord_id,actor_username,user_agent,environment,metadata,occurrences,first_seen_at,last_seen_at,created_at,resolved_at,resolution_note";
  if (!exportAll) {
    const { data, error } = await db.from("error_incidents")
      .select(columns)
      .order("last_seen_at", { ascending: false })
      .limit(200);
    if (error) return NextResponse.json({ error: "incident_query_failed" }, { status: 500 });
    return NextResponse.json({ incidents: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
  }

  const incidents: Array<Record<string, unknown>> = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await db.from("error_incidents")
      .select(columns)
      .order("last_seen_at", { ascending: false })
      .range(offset, offset + pageSize - 1);
    if (error) return NextResponse.json({ error: "incident_export_failed" }, { status: 500 });
    const batch = data ?? [];
    incidents.push(...batch);
    if (batch.length < pageSize) break;
    if (incidents.length >= 20000) {
      return NextResponse.json({ error: "incident_export_limit_exceeded", limit: 20000 }, { status: 413 });
    }
  }
  return NextResponse.json({ incidents, exportedAt: new Date().toISOString(), total: incidents.length }, {
    headers: { "Cache-Control": "no-store" },
  });
}
