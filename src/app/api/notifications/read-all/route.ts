import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { logEvent } from "@/lib/audit";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ ok: false, db: false });
  await db.from("notifications").update({ read_at: new Date().toISOString() }).eq("discord_id", session.userId).is("read_at", null);
  await logEvent({ discordId: session.userId, username: session.username, action: "notification.read_all", details: {}, page: "/api/notifications/read-all", userAgent: req.headers.get("user-agent") || "" });
  return NextResponse.json({ ok: true });
}
