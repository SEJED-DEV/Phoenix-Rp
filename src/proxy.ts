import { NextResponse, type NextRequest } from "next/server";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import {
  getSessionSecret,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/session-token";
import { updateSession } from "@/lib/supabase/middleware";

async function denyStaffPage(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname !== "/staff" && !pathname.startsWith("/staff/")) return false;

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token, getSessionSecret());
  const userId = typeof session?.userId === "string" ? session.userId : "";
  if (!userId) return true;

  const access = await getUserAccess(userId);
  return !access.permissions.includes(PERMISSIONS.PANEL_ACCESS);
}

export async function proxy(request: NextRequest) {
  if (await denyStaffPage(request)) {
    return new NextResponse("Not Found", { status: 404 });
  }
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files with extensions
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
