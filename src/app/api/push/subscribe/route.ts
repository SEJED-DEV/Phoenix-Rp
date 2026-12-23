import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptString } from "@/lib/crypto";
import { logEvent } from "@/lib/audit";

type SubscribeBody = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

function validPushEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return false;
    const host = url.hostname.toLowerCase();
    return host === "fcm.googleapis.com"
      || host === "updates.push.services.mozilla.com"
      || host.endsWith(".push.apple.com")
      || host.endsWith(".notify.windows.com");
  } catch {
    return false;
  }
}

function validKey(value: unknown, expectedBytes: number): value is string {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value)) return false;
  try { return Buffer.from(value, "base64url").length === expectedBytes; }
  catch { return false; }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const raw = await req.text();
  if (raw.length > 8192) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  const body = (() => { try { return JSON.parse(raw) as SubscribeBody; } catch { return null; } })();
  const endpoint = body?.endpoint;
  const p256dh = body?.keys?.p256dh;
  const auth = body?.keys?.auth;
  if (!validPushEndpoint(endpoint) || !validKey(p256dh, 65) || !validKey(auth, 16)) {
    return NextResponse.json({ error: "invalid_subscription" }, { status: 400 });
  }

  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const { data: existing, error: lookupError } = await db
    .from("push_subscriptions").select("discord_id").eq("endpoint", endpoint).maybeSingle();
  if (lookupError) return NextResponse.json({ error: "subscription_lookup_failed" }, { status: 503 });
  if (existing && existing.discord_id !== session.userId) {
    return NextResponse.json({ error: "subscription_already_owned" }, { status: 409 });
  }
  if (!existing) {
    const { count, error: countError } = await db
      .from("push_subscriptions").select("id", { count: "exact", head: true }).eq("discord_id", session.userId);
    if (countError) return NextResponse.json({ error: "subscription_limit_check_failed" }, { status: 503 });
    if ((count ?? 0) >= 10) return NextResponse.json({ error: "subscription_limit_reached" }, { status: 429 });
  }

  const values = {
    discord_id: session.userId,
    endpoint,
    p256dh_enc: encryptString(p256dh),
    auth_enc: encryptString(auth),
    user_agent: (req.headers.get("user-agent") || "").slice(0, 500),
    updated_at: new Date().toISOString(),
  };
  const result = existing
    ? await db.from("push_subscriptions").update(values).eq("endpoint", endpoint).eq("discord_id", session.userId)
    : await db.from("push_subscriptions").insert(values);

  if (result.error) {
    await logEvent({ discordId: session.userId, username: session.username, action: "push.subscribe.error", details: { code: result.error.code || "unknown" }, page: "/profile", userAgent: req.headers.get("user-agent") || "" });
    return NextResponse.json({ error: result.error.code === "23505" ? "subscription_already_registered" : "subscription_save_failed" }, { status: result.error.code === "23505" ? 409 : 500 });
  }

  await logEvent({ discordId: session.userId, username: session.username, action: "push.subscribe.success", details: { endpointHost: new URL(endpoint).host }, page: "/profile", userAgent: req.headers.get("user-agent") || "" });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const raw = await req.text();
  if (raw.length > 4096) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  const body = (() => { try { return JSON.parse(raw) as SubscribeBody; } catch { return null; } })();
  const endpoint = body?.endpoint;
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  let query = db.from("push_subscriptions").delete().eq("discord_id", session.userId);
  if (endpoint) query = query.eq("endpoint", endpoint);
  const { error } = await query;
  if (error) return NextResponse.json({ error: "unsubscribe_failed" }, { status: 500 });
  await logEvent({ discordId: session.userId, username: session.username, action: "push.unsubscribe", details: { hasEndpoint: !!endpoint }, page: "/profile", userAgent: req.headers.get("user-agent") || "" });
  return NextResponse.json({ ok: true });
}
