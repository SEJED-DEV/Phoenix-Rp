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

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "identify guilds.members.read",
  });

  return NextResponse.redirect(
    `https://discord.com/api/oauth2/authorize?${params.toString()}`,
  );
}
