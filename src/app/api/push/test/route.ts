import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptString } from "@/lib/crypto";
import { logEvent } from "@/lib/audit";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@phoenixrp.online";
  if (!pub || !priv) {
    await logEvent({ discordId: session.userId, username: session.username, action: "push.test.not_configured", page: "/profile", userAgent: req.headers.get("user-agent") || "" });
    return NextResponse.json({ error: "push_not_configured" }, { status: 503 });
  }
  const db = createAdminClient();
  if (!db) {
    await logEvent({ discordId: session.userId, username: session.username, action: "push.test.db_missing", page: "/profile", userAgent: req.headers.get("user-agent") || "" });
    return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  }
  const { data } = await db.from("push_subscriptions").select("endpoint,p256dh_enc,auth_enc").eq("discord_id", session.userId);
  const subs = (data ?? []) as { endpoint: string; p256dh_enc: string; auth_enc: string }[];
  if (!subs.length) {
    await logEvent({ discordId: session.userId, username: session.username, action: "push.test.no_subscription", page: "/profile", userAgent: req.headers.get("user-agent") || "" });
    return NextResponse.json({ ok: true, sent: 0 });
  }
  webpush.setVapidDetails(subject, pub, priv);
  const body = (await req.json().catch(() => ({}))) as { title?: string; body?: string; url?: string };
  const payload = JSON.stringify({ title: body.title || "Phoenix RP", body: body.body || "Test notification", url: body.url || "/profile" });
  let sent = 0;
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: decryptString(s.p256dh_enc), auth: decryptString(s.auth_enc) } }, payload);
      sent++;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await logEvent({ discordId: session.userId, username: session.username, action: "push.test.send_error", details: { message: msg }, page: "/profile", userAgent: req.headers.get("user-agent") || "" });
      const status = (err as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
      }
    }
  }
  await logEvent({ discordId: session.userId, username: session.username, action: "push.test.sent", details: { sent, total: subs.length }, page: "/profile", userAgent: req.headers.get("user-agent") || "" });
  return NextResponse.json({ ok: true, sent });
}
