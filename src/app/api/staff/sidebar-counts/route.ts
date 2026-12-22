import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { ALL_PERMISSIONS, PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.PANEL_ACCESS)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const permissions = access.permissions;
  const canViewApplications = permissions.some((p) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_VIEW, PERMISSIONS.APPLICATIONS_REVIEW].includes(p as typeof PERMISSIONS.APPLICATIONS_MANAGE));
  const canViewUpdates = isOwner(session.userId) || permissions.includes(PERMISSIONS.UPDATES_MANAGE);
  let applicationsPending = 0;
  let applicationsOnHold = 0;
  if (canViewApplications) {
    const db = createAdminClient();
    if (db) {
      const [pendingResult, holdResult] = await Promise.all([
        db.from("application_submissions").select("id", { count: "exact", head: true }).eq("status", "pending"),
        db.from("application_submissions").select("id", { count: "exact", head: true }).eq("status", "on_hold"),
      ]);
      applicationsPending = pendingResult.count ?? 0;
      applicationsOnHold = holdResult.count ?? 0;
    }
  }
  const canViewErrors = ALL_PERMISSIONS.every((permission) => permissions.includes(permission));
  let openErrors = 0;
  if (canViewErrors) {
    const db = createAdminClient();
    if (db) {
      const { count } = await db.from("error_incidents").select("id", { count: "exact", head: true }).is("resolved_at", null);
      openErrors = count ?? 0;
    }
  }
  let deploymentFailed = false;
  if (canViewUpdates) {
    try {
      const status = JSON.parse(await readFile("/var/lib/phoenix-rp-updater/status.json", "utf8")) as { state?: string };
      deploymentFailed = status.state === "failed";
    } catch {}
  }
  return NextResponse.json({ applicationsPending, applicationsOnHold, deploymentFailed, openErrors }, { headers: { "Cache-Control": "no-store" } });
}
