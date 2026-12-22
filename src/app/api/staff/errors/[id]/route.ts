import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { ALL_PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { redactDiagnosticText, sanitizeDiagnosticValue } from "@/lib/errors/sanitize";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !ALL_PERMISSIONS.every((permission) => access?.permissions.includes(permission))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const { data: incident, error } = await db.from("error_incidents")
    .select("id,source,severity,message,stack,route,actor_discord_id,actor_username,user_agent,environment,metadata,occurrences,first_seen_at,last_seen_at,created_at,resolved_at")
    .eq("id", id).maybeSingle();
  if (error) return NextResponse.json({ error: "incident_query_failed" }, { status: 500 });
  if (!incident) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const incidentTime = new Date(incident.last_seen_at).getTime();
  const from = new Date(incidentTime - 60_000).toISOString();
  const to = new Date(incidentTime).toISOString();
  const { data: activity, error: activityError } = await db.from("audit_logs")
    .select("discord_id,username,action,page,details,created_at")
    .gte("created_at", from)
    .lte("created_at", to)
    .order("created_at", { ascending: true })
    .limit(300);

  const report = {
    generatedAt: new Date().toISOString(),
    incident: {
      ...incident,
      message: redactDiagnosticText(incident.message),
      stack: redactDiagnosticText(incident.stack),
      route: redactDiagnosticText(incident.route, 500),
      user_agent: redactDiagnosticText(incident.user_agent, 500),
      metadata: sanitizeDiagnosticValue(incident.metadata),
    },
    activityWindow: { startsAt: from, endsAt: to, description: "Recorded activity during the 60 seconds immediately before the latest occurrence." },
    activity: (activity ?? []).map((event) => ({
      timestamp: event.created_at,
      actor: event.username || event.discord_id || "Unknown",
      actorDiscordId: event.discord_id,
      action: event.action,
      page: event.page,
      details: sanitizeDiagnosticValue(event.details ?? {}),
    })),
    activityQueryError: activityError ? "Activity timeline could not be loaded." : null,
  };
  return NextResponse.json({ report }, { headers: { "Cache-Control": "no-store" } });
}
