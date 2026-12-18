import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { logEvent } from "@/lib/audit";

type Body = { action?: string; details?: Record<string, unknown>; page?: string };

export async function POST(req: Request) {
  const session = await getSession();
  const body = (await req.json().catch(() => ({}))) as Body;
  const action = typeof body.action === "string" ? body.action.slice(0, 120) : "unknown";
  const details = body.details && typeof body.details === "object" ? body.details as Record<string, unknown> : {};
  const page = typeof body.page === "string" ? body.page.slice(0, 200) : "";
  await logEvent({
    discordId: session?.userId ?? null,
    username: session?.username ?? null,
    action,
    details,
    page,
    userAgent: req.headers.get("user-agent") || "",
  });
  return NextResponse.json({ ok: true });
}
