import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !isOwner(session.userId) || !access?.permissions.includes(PERMISSIONS.ROLES_MANAGE)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const roleId = new URL(request.url).searchParams.get("roleId")?.trim() || "";
  if (!/^\d{15,22}$/.test(roleId)) return NextResponse.json({ error: "invalid_role_id" }, { status: 400 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const { data, error } = await db.from("discord_member_directory")
    .select("discord_id,username,display_name,avatar")
    .eq("is_in_guild", true).contains("role_ids", [roleId])
    .order("username").limit(2000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const members = (data ?? []).map((member) => ({
    id: member.discord_id, username: member.username, displayName: member.display_name, avatar: member.avatar,
  }));
  return NextResponse.json({ members, count: members.length, source: "saved_directory" });
}
