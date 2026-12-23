import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { redactDiagnosticText, safeDiagnosticRoute, sanitizeDiagnosticValue } from "@/lib/errors/sanitize";

const intakeWindows = new Map<string, { startedAt: number; count: number }>();
const recordedRateLimitWindows = new Map<string, number>();

function rateLimitKey(sessionId: string | undefined, request: Request) {
  if (sessionId) return `user:${sessionId}`;
  const trustedProxyIp = request.headers.get("cf-connecting-ip")?.trim();
  return `visitor:${trustedProxyIp ? fingerprintFor("ip", trustedProxyIp, "", "") : "shared"}`;
}

function rateLimitDecision(key: string) {
  const now = Date.now();
  let current = intakeWindows.get(key);
  if (!current || now - current.startedAt >= 60_000) {
    current = { startedAt: now, count: 1 };
    intakeWindows.set(key, current);
    if (intakeWindows.size > 2000) {
      for (const [entry, value] of intakeWindows) if (now - value.startedAt >= 60_000) intakeWindows.delete(entry);
    }
  } else {
    current.count += 1;
  }
  return { limited: current.count > 20, windowStartedAt: new Date(current.startedAt).toISOString() };
}

type ErrorPayload = {
  source?: unknown;
  severity?: unknown;
  message?: unknown;
  stack?: unknown;
  route?: unknown;
  fingerprint?: unknown;
  metadata?: unknown;
};

function fingerprintFor(source: string, message: string, route: string, stack: string) {
  const input = [source, message, route, stack.split("\n").slice(0, 3).join("\n")].join("|");
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > 16384) return NextResponse.json({ ok: false }, { status: 413 });
  const rawBody = await request.text();
  if (rawBody.length > 16384) return NextResponse.json({ ok: false }, { status: 413 });

  const body = (() => { try { return JSON.parse(rawBody) as ErrorPayload; } catch { return null; } })();
  if (!body || typeof body.message !== "string" || !body.message.trim()) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const db = createAdminClient();
  if (!db) return NextResponse.json({ ok: false, error: "diagnostics_unavailable" }, { status: 503 });

  const session = await getSession().catch(() => null);
  const identityKey = rateLimitKey(session?.userId, request);
  const decision = rateLimitDecision(identityKey);
  if (decision.limited) {
    const eventKey = createHash("sha256").update(`error-intake|${identityKey}|${decision.windowStartedAt}`).digest("hex");
    const lastRecorded = recordedRateLimitWindows.get(eventKey);
    if (!lastRecorded) {
      recordedRateLimitWindows.set(eventKey, Date.now());
      if (recordedRateLimitWindows.size > 4000) {
        for (const [key, recordedAt] of recordedRateLimitWindows) if (Date.now() - recordedAt > 120_000) recordedRateLimitWindows.delete(key);
      }
      const { error: rateLimitWriteError } = await db.from("rate_limit_events").upsert({
        event_key: eventKey,
        source: "error-intake",
        route: "/api/errors",
        actor_discord_id: session?.userId ?? null,
        actor_username: session?.username ?? null,
        identity_kind: session?.userId ? "user" : "visitor",
        window_started_at: decision.windowStartedAt,
        window_seconds: 60,
        request_limit: 20,
        blocked_at: new Date().toISOString(),
        environment: process.env.NODE_ENV || "unknown",
      }, { onConflict: "event_key", ignoreDuplicates: true });
      if (rateLimitWriteError) console.error("[rate-limit-center] Could not record an error-intake limit event", rateLimitWriteError);
    }
    return NextResponse.json({ ok: false }, { status: 202 });
  }
  const source = redactDiagnosticText(body.source || "client", 80) || "client";
  const message = redactDiagnosticText(body.message, 4000);
  const stack = redactDiagnosticText(body.stack, 10000);
  const route = safeDiagnosticRoute(body.route);
  const severity = body.severity === "fatal" || body.severity === "warning" ? body.severity : "error";
  const fingerprint = fingerprintFor(source, message, route, stack);
  const now = new Date().toISOString();
  const cutoff = new Date(Date.now() - 60_000).toISOString();

  try {
    const { data: existing } = await db
      .from("error_incidents")
      .select("id,occurrences")
      .eq("fingerprint", fingerprint)
      .gte("last_seen_at", cutoff)
      .order("last_seen_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing?.id) {
      await db.from("error_incidents").update({
        occurrences: Number(existing.occurrences || 1) + 1,
        last_seen_at: now,
      }).eq("id", existing.id);
    } else {
      const { error } = await db.from("error_incidents").insert({
        fingerprint,
        source,
        severity,
        message,
        stack,
        route,
        actor_discord_id: session?.userId ?? null,
        actor_username: session?.username ?? null,
        user_agent: redactDiagnosticText(request.headers.get("user-agent") || "", 500),
        environment: process.env.NODE_ENV || "unknown",
        metadata: sanitizeDiagnosticValue(body.metadata ?? {}),
        first_seen_at: now,
        last_seen_at: now,
      });
      if (error) throw error;
    }
    return NextResponse.json({ ok: true }, { status: 202 });
  } catch (error) {
    // Diagnostics must never turn the original page failure into another user-facing failure.
    console.error("[error-monitor] Could not persist an incident", error);
    return NextResponse.json({ ok: false }, { status: 202 });
  }
}
