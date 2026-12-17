import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ ok: false, db: false });
  await db.from("notifications").update({ read_at: new Date().toISOString() }).eq("discord_id", session.userId).is("read_at", null);
  return NextResponse.json({ ok: true });
}
