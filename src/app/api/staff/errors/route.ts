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

export async function GET() {
  const auth = await authorizeFullAccess();
  if (!auth) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const { data, error } = await db.from("error_incidents")
    .select("id,source,severity,message,stack,route,actor_discord_id,actor_username,user_agent,environment,metadata,occurrences,first_seen_at,last_seen_at,created_at,resolved_at")
    .order("last_seen_at", { ascending: false })
    .limit(200);
  if (error) return NextResponse.json({ error: "incident_query_failed" }, { status: 500 });
  return NextResponse.json({ incidents: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}
