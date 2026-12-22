import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";

export async function requireApplicationManage(request: Request) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const perms = access?.permissions ?? [];
  if (!session || !perms.includes(PERMISSIONS.PANEL_ACCESS) || !perms.includes(PERMISSIONS.APPLICATIONS_MANAGE)) {
    return { ok: false as const, response: NextResponse.json({ error: "not_found" }, { status: 404 }) };
  }
  return { ok: true as const, session, access, userAgent: request.headers.get("user-agent") || "" };
}
