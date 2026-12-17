import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptString } from "@/lib/crypto";

type TestBody = { discordId?: string; title?: string; body?: string; url?: string };

function configureWebPush() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@phoenixrp.online";
  if (!publicKey || !privateKey) return null;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  return true;
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const access = await getUserAccess(session.userId);
  const body = (await req.json().catch(() => ({}))) as TestBody;
  const targetId =
    typeof body.discordId === "string" && access.permissions.includes(PERMISSIONS.NOTIFICATIONS_MANAGE)
      ? body.discordId
      : session.userId;
  const title = typeof body?.title === "string" ? body.title : "Phoenix RP";
  const message = typeof body?.body === "string" ? body.body : "Test notification";
  const url = typeof body?.url === "string" ? body.url : "/profile";

  if (!configureWebPush()) return NextResponse.json({ error: "push_not_configured" }, { status: 400 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 400 });

  const { data: subs } = await db.from("push_subscriptions").select("endpoint,p256dh_enc,auth_enc").eq("discord_id", targetId);
  const results: Array<{ endpoint: string; ok: boolean; status?: number }> = [];
  for (const sub of (subs ?? []) as Array<{ endpoint: string; p256dh_enc: string; auth_enc: string }>) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: decryptString(sub.p256dh_enc), auth: decryptString(sub.auth_enc) } },
        JSON.stringify({ title, body: message, url })
      );
      results.push({ endpoint: sub.endpoint, ok: true });
    } catch (err: unknown) {
      const status = typeof err === "object" && err && "statusCode" in err ? Number((err as { statusCode?: number }).statusCode) : undefined;
      results.push({ endpoint: sub.endpoint, ok: false, status });
      if (status === 404 || status === 410) {
        await db.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      }
    }
  }
  return NextResponse.json({ ok: true, sent: results.filter(r => r.ok).length, results });
}
