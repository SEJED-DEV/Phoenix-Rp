import { NextRequest, NextResponse } from "next/server";
import { clearSession, getSession } from "@/lib/auth";
import { getSiteUrl } from "@/lib/site-url";
import { logEvent } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const session = await getSession();
  await logEvent({ discordId: session?.userId ?? null, username: session?.username ?? null, action: "auth.logout", page: "/", userAgent: req.headers.get("user-agent") || "" });
  await clearSession();
  return NextResponse.redirect(new URL("/", getSiteUrl(req.nextUrl.origin)));
}
