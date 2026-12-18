import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptString } from "@/lib/crypto";
import { logEvent } from "@/lib/audit";

type SubscribeBody = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as SubscribeBody | null;
  const endpoint = body?.endpoint;
  const p256dh = body?.keys?.p256dh;
  const auth = body?.keys?.auth;
  if (!endpoint || !p256dh || !auth) {
    await logEvent({ discordId: session.userId, username: session.username, action: "push.subscribe.invalid", details: { hasEndpoint: !!endpoint }, page: "/profile", userAgent: req.headers.get("user-agent") || "" });
    return NextResponse.json({ error: "invalid_subscription" }, { status: 400 });
  }
  const db = createAdminClient();
  if (!db) {
    await logEvent({ discordId: session.userId, username: session.username, action: "push.subscribe.db_missing", details: {}, page: "/profile", userAgent: req.headers.get("user-agent") || "" });
    return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  }
  const { error } = await db.from("push_subscriptions").upsert({
    discord_id: session.userId,
    endpoint,
    p256dh_enc: encryptString(String(p256dh)),
    auth_enc: encryptString(String(auth)),
    user_agent: req.headers.get("user-agent") || "",
    updated_at: new Date().toISOString(),
  }, { onConflict: "endpoint" });
  if (error) {
    await logEvent({ discordId: session.userId, username: session.username, action: "push.subscribe.error", details: { message: error.message }, page: "/profile", userAgent: req.headers.get("user-agent") || "" });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  await logEvent({ discordId: session.userId, username: session.username, action: "push.subscribe.success", details: { endpointHost: (() => { try { return new URL(endpoint).host; } catch { return ""; } })() }, page: "/profile", userAgent: req.headers.get("user-agent") || "" });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as SubscribeBody | null;
  const endpoint = body?.endpoint;
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  let q = db.from("push_subscriptions").delete().eq("discord_id", session.userId);
  if (endpoint) q = q.eq("endpoint", endpoint);
  await q;
  await logEvent({ discordId: session.userId, username: session.username, action: "push.unsubscribe", details: { hasEndpoint: !!endpoint }, page: "/profile", userAgent: req.headers.get("user-agent") || "" });
  return NextResponse.json({ ok: true });
}
