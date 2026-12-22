import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { PERMISSIONS } from "@/lib/staff/constants";
import { listStaffRoles } from "@/lib/staff/roles";
import { validateRoleOrder } from "@/lib/staff/role-order";
import { logEvent } from "@/lib/audit";

export async function POST(request: Request) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !isOwner(session.userId) || !access?.permissions.includes(PERMISSIONS.ROLES_MANAGE)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const body = (await request.json().catch(() => ({}))) as { orderedIds?: unknown };
  const roles = await listStaffRoles(db);
  const result = validateRoleOrder(roles, body.orderedIds);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

  // Spec/ruling invariant: never persist an order in a state with no editable admin-capable role.
  const hasAdminCapability = roles.some(
    (r) => !r.locked && r.name !== "Owner" && r.permissions.includes("panel.access") && r.permissions.includes("roles.manage")
  );
  if (!hasAdminCapability) {
    return NextResponse.json({ error: "admin_capability_required" }, { status: 400 });
  }

  const original = new Map(roles.map((r) => [r.id, r.sort_order]));
  const applied: string[] = [];
  for (const [index, id] of result.orderedIds.entries()) {
    const { error } = await db.from("staff_roles").update({ sort_order: index }).eq("id", id);
    if (error) {
      // Best-effort restore already-updated roles.
      for (const doneId of applied) {
        const prev = original.get(doneId);
        if (typeof prev === "number") await db.from("staff_roles").update({ sort_order: prev }).eq("id", doneId);
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    applied.push(id);
  }

  await logEvent({
    discordId: session.userId,
    username: session.username,
    action: "staff.role.reorder",
    details: { count: result.orderedIds.length },
    page: "/staff/settings",
    userAgent: request.headers.get("user-agent") || "",
  });

  return NextResponse.json({ ok: true });
}
