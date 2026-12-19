import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { logEvent } from "@/lib/audit";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = typeof body?.id === "string" ? body.id : null;
  if (!id) return NextResponse.json({ error: "missing_id" }, { status: 400 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ ok: false, db: false });
  await db.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).eq("discord_id", session.userId);
  await logEvent({ discordId: session.userId, username: session.username, action: "notification.read", details: { id }, page: "/api/notifications/read", userAgent: req.headers.get("user-agent") || "" });
  return NextResponse.json({ ok: true });
}
