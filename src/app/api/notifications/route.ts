import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { syncUpdateNotifications } from "@/lib/update-notifications";

type NotificationRow = { id: string; title: string; body: string; link: string; kind: string; read_at: string | null; created_at: string };

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ authenticated: false, items: [], unreadCount: 0 });
  await syncUpdateNotifications().catch(() => undefined);
  const db = createAdminClient();
  if (!db) return NextResponse.json({ authenticated: true, items: [], unreadCount: 0, db: false });
  const { data } = await db
    .from("notifications")
    .select("id,title,body,link,kind,read_at,created_at")
    .eq("discord_id", session.userId)
    .order("created_at", { ascending: false })
    .limit(20);
  const items = (data ?? []) as NotificationRow[];
  const unreadCount = items.filter((n) => !n.read_at).length;
  return NextResponse.json({ authenticated: true, items, unreadCount });
}
