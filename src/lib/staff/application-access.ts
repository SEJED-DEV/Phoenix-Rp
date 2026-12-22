import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS, type PermissionKey } from "@/lib/staff/constants";

export async function requireApplicationPermission(request: Request, required: PermissionKey | PermissionKey[]) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const perms = access?.permissions ?? [];
  const requiredList = Array.isArray(required) ? required : [required];
  const hasLegacyFullAccess = perms.includes(PERMISSIONS.APPLICATIONS_MANAGE);
  const hasRequired = requiredList.every((permission) => hasLegacyFullAccess || perms.includes(permission));
  if (!session || !perms.includes(PERMISSIONS.PANEL_ACCESS) || !hasRequired) {
    return { ok: false as const, response: NextResponse.json({ error: "not_found" }, { status: 404 }) };
  }
  return { ok: true as const, session, access, userAgent: request.headers.get("user-agent") || "" };
}
\nexport const requireApplicationManage = (request: Request) => requireApplicationPermission(request, PERMISSIONS.APPLICATIONS_MANAGE);\n
export async function requireApplicationAnyPermission(request: Request, required: PermissionKey[]) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const perms = access?.permissions ?? [];
  const allowed = perms.includes(PERMISSIONS.APPLICATIONS_MANAGE) || required.some((permission) => perms.includes(permission));
  if (!session || !perms.includes(PERMISSIONS.PANEL_ACCESS) || !allowed) {
    return { ok: false as const, response: NextResponse.json({ error: "not_found" }, { status: 404 }) };
  }
  return { ok: true as const, session, access, userAgent: request.headers.get("user-agent") || "" };
}
