import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { fetchDiscordRoleMembers } from "@/lib/discord-roles";

export async function GET(request: Request) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !isOwner(session.userId) || !access?.permissions.includes(PERMISSIONS.ROLES_MANAGE)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const roleId = new URL(request.url).searchParams.get("roleId")?.trim() || "";
  if (!/^\d{15,22}$/.test(roleId)) {
    return NextResponse.json({ error: "invalid_role_id" }, { status: 400 });
  }

  const result = await fetchDiscordRoleMembers(roleId);
  if (!result.ok) {
    const status = result.error === "discord_rate_limited" ? 429 : result.error === "discord_not_configured" ? 503 : 502;
    const retryAfterMs = "retryAfterMs" in result && typeof result.retryAfterMs === "number"
      ? result.retryAfterMs
      : undefined;
    return NextResponse.json(
      { error: result.error, retryAfterMs },
      { status, headers: retryAfterMs !== undefined ? { "Retry-After": String(Math.ceil(retryAfterMs / 1000)) } : undefined }
    );
  }
  return NextResponse.json({ members: result.members, count: result.members.length });
}
