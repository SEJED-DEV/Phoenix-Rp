import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site-url";

export async function GET(req: NextRequest) {
  const siteUrl = getSiteUrl(req.nextUrl.origin);
  const redirectUri =
    process.env.NODE_ENV === "production"
      ? process.env.DISCORD_REDIRECT_URI || `${siteUrl}/api/auth/callback`
      : `${req.nextUrl.origin}/api/auth/callback`;

  const clientId =
    process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID ||
    process.env.DISCORD_CLIENT_ID ||
    "";

  const state = randomBytes(32).toString("base64url");
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "identify guilds.members.read",
    state,
  });

  const response = NextResponse.redirect(`https://discord.com/api/oauth2/authorize?${params.toString()}`);
  response.cookies.set("phoenix_discord_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/callback",
    maxAge: 10 * 60,
  });
  return response;
}
