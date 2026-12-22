import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  acquireGlobalDiscordRoleSync, releaseGlobalDiscordRoleSync,
  renewGlobalDiscordRoleSync, runDiscordRoleDirectoryScan,
} from "@/lib/discord-role-sync";

export const dynamic = "force-dynamic";
export const maxDuration = 3600;

async function runSync(db: NonNullable<ReturnType<typeof createAdminClient>>, actor: string, force: boolean) {
  const scanId = randomUUID();
  const lease = await acquireGlobalDiscordRoleSync(db, scanId, actor, force);
  if (!lease.acquired) return { skipped: true, reason: lease.reason, lastCompletedAt: lease.last_completed_at };

  try {
    const result = await runDiscordRoleDirectoryScan(db, scanId, async () => {
      await renewGlobalDiscordRoleSync(db, scanId);
    });
    await releaseGlobalDiscordRoleSync(db, scanId, true);
    return { skipped: false, ...result };
  } catch (error) {
    const message = error instanceof Error ? error.message : "discord_role_sync_failed";
    await releaseGlobalDiscordRoleSync(db, scanId, false, message);
    throw error;
  }
}

export async function GET() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !isOwner(session.userId) || !access?.permissions.includes(PERMISSIONS.ROLES_MANAGE)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const { data, error } = await db.from("discord_role_sync_state").select("last_started_at,last_completed_at,last_requested_by,last_error,locked_until").eq("id", 1).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ state: data || null });
}

export async function POST(_request: Request) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !isOwner(session.userId) || !access?.permissions.includes(PERMISSIONS.ROLES_MANAGE)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  try {
    const result = await runSync(db, session.userId, true);
    if (result.skipped) return NextResponse.json({ error: result.reason, ...result }, { status: 409 });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "discord_role_sync_failed" }, { status: 502 });
  }
}

export async function PUT(request: Request) {
  const secret = process.env.PHOENIX_DISCORD_SYNC_SECRET?.trim();
  const authorization = request.headers.get("authorization") || "";
  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  try {
    const result = await runSync(db, "system:daily-discord-role-sync", false);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "discord_role_sync_failed" }, { status: 502 });
  }
}
