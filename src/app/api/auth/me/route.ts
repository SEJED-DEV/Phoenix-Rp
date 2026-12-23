import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { getLockedOwnerDiscordId } from "@/lib/staff/constants";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ authenticated: false }, { status: 200 });
  const access = await getUserAccess(session.userId);
  return Response.json({
    authenticated: true,
    user: {
      id: session.userId,
      username: session.username,
      avatar: session.avatar,
      roles: access.roles.map((r) => ({ id: r.id, name: r.name, color: r.color })),
      permissions: access.permissions,
      isStaff: access.isStaff,
      isOwner: session.userId === LOCKED_OWNER_DISCORD_ID,
    },
  });
}
