import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { redactDiagnosticText, safeDiagnosticRoute, sanitizeDiagnosticValue } from "@/lib/errors/sanitize";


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
  const identity = session?.userId
    ? `user:${session.userId}`
    : `visitor:${request.headers.get("cf-connecting-ip")?.trim() || "shared"}`;
  const bucketKey = createHash("sha256").update(`phoenix-rate-limit|error-intake|${identity}`).digest("hex");
  const { data: limitRows, error: limitError } = await db.rpc("consume_rate_limit", {
    p_bucket_key: bucketKey,
    p_window_seconds: 60,
    p_request_limit: 20,
  });
  if (limitError || !Array.isArray(limitRows) || !limitRows[0]) {
    console.error("[rate-limit-center] Durable limiter unavailable", limitError);
    return NextResponse.json({ ok: false, error: "rate_limit_unavailable" }, { status: 503 });
  }
  const decision = limitRows[0] as { allowed: boolean; request_count: number; window_started_at: string };
  if (!decision.allowed) {
    const eventKey = createHash("sha256").update(`error-intake|${bucketKey}|${decision.window_started_at}`).digest("hex");
    const { error: eventError } = await db.from("rate_limit_events").upsert({
      event_key: eventKey,
      source: "error-intake",
      route: "/api/errors",
      actor_discord_id: session?.userId ?? null,
      actor_username: session?.username ?? null,
      identity_kind: session?.userId ? "user" : "visitor",
      window_started_at: decision.window_started_at,
      window_seconds: 60,
      request_limit: 20,
      blocked_count: 1,
      blocked_at: new Date().toISOString(),
      environment: process.env.NODE_ENV || "unknown",
    }, { onConflict: "event_key", ignoreDuplicates: true });
    if (eventError) console.error("[rate-limit-center] Could not record an error-intake limit event", eventError);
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
