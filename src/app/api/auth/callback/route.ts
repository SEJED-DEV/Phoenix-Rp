import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createSession, setSessionCookie } from "@/lib/auth";
import { getSiteUrl } from "@/lib/site-url";
import { upsertProfile } from "@/lib/staff/access";
import { encryptString } from "@/lib/crypto";
import { logEvent } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const siteUrl = getSiteUrl(req.nextUrl.origin);
  const code = req.nextUrl.searchParams.get("code");
  const returnedState = req.nextUrl.searchParams.get("state") || "";
  const storedState = req.cookies.get("phoenix_discord_oauth_state")?.value || "";
  const stateMatches = !!returnedState && !!storedState && Buffer.byteLength(returnedState) === Buffer.byteLength(storedState) && timingSafeEqual(Buffer.from(returnedState), Buffer.from(storedState));
  if (!stateMatches) {
    const response = NextResponse.redirect(new URL("/?error=oauth_state_invalid", siteUrl));
    response.cookies.delete("phoenix_discord_oauth_state");
    return response;
  }
  if (!code) {
    return NextResponse.redirect(new URL("/?error=no_code", siteUrl));
  }

  try {
    const redirectUri =
      process.env.DISCORD_REDIRECT_URI || `${siteUrl}/api/auth/callback`;

    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID!,
        client_secret: process.env.DISCORD_CLIENT_SECRET!,
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/?error=token_exchange_failed", siteUrl));
    }

    const { access_token } = (await tokenRes.json()) as { access_token: string };

    const userRes = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    if (!userRes.ok) {
      return NextResponse.redirect(new URL("/?error=user_fetch_failed", siteUrl));
    }

    const user = (await userRes.json()) as {
      id: string;
      username: string;
      discriminator?: string;
      avatar?: string | null;
    };

    const avatar = user.avatar
      ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`
      : `https://cdn.discordapp.com/embed/avatars/${Number.parseInt(user.discriminator || "0", 10) % 5}.png`;

    // Store profile + roles + welcome notification in DB (best-effort).
    await upsertProfile({ discordId: user.id, username: user.username, avatar, accessToken: access_token });
    await logEvent({ discordId: user.id, username: user.username, action: "auth.login.success", page: "/api/auth/callback", userAgent: req.headers.get("user-agent") || "" });

    const token = await createSession({
      userId: user.id,
      username: user.username,
      discriminator: user.discriminator || "0",
      avatar,
      accessToken: encryptString(access_token),
    });

    await setSessionCookie(token);
    const response = NextResponse.redirect(new URL("/", siteUrl));
    response.cookies.delete("phoenix_discord_oauth_state");
    return response;
  } catch (error) {
    console.error("OAuth callback error:", error);
    return NextResponse.redirect(new URL("/?error=internal", siteUrl));
  }
}
