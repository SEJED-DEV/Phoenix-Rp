import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { fetchDiscordStatus } from "@/lib/discord-roles";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";

export async function GET() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !isOwner(session.userId) || !access?.permissions.includes(PERMISSIONS.SETTINGS_MANAGE)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json(await fetchDiscordStatus());
}
