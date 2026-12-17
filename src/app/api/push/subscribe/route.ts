import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptString } from "@/lib/crypto";

type SubscribeBody = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as SubscribeBody | null;
  const endpoint = body?.endpoint;
  const p256dh = body?.keys?.p256dh;
  const auth = body?.keys?.auth;
  if (!endpoint || !p256dh || !auth) return NextResponse.json({ error: "invalid_subscription" }, { status: 400 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ ok: false, db: false });
  const { error } = await db.from("push_subscriptions").upsert({
    discord_id: session.userId,
    endpoint,
    p256dh_enc: encryptString(String(p256dh)),
    auth_enc: encryptString(String(auth)),
    user_agent: req.headers.get("user-agent") || "",
    updated_at: new Date().toISOString(),
  }, { onConflict: "endpoint" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as SubscribeBody | null;
  const endpoint = body?.endpoint;
  const db = createAdminClient();
  if (!db) return NextResponse.json({ ok: false, db: false });
  let q = db.from("push_subscriptions").delete().eq("discord_id", session.userId);
  if (endpoint) q = q.eq("endpoint", endpoint);
  await q;
  return NextResponse.json({ ok: true });
}
