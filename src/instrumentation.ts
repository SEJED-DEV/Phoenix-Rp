import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redactDiagnosticText, safeDiagnosticRoute, sanitizeDiagnosticValue } from "@/lib/errors/sanitize";

type RequestErrorContext = {
  routerKind?: string;
  routePath?: string;
  routeType?: string;
  renderSource?: string;
  revalidateReason?: string;
  renderType?: string;
};

function fingerprint(source: string, message: string, route: string, stack: string) {
  const value = [source, message, route, stack.split("\\n").slice(0, 3).join("\\n")].join("|");
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export async function onRequestError(
  error: unknown,
  request: NextRequest,
  context: RequestErrorContext,
) {
  const exception = error instanceof Error ? error : new Error(String(error ?? "Unknown server request error"));
  const message = redactDiagnosticText(exception.message || "Unhandled server request error", 4000);
  const stack = redactDiagnosticText(exception.stack || "", 10000);
  const route = safeDiagnosticRoute(context.routePath || request.nextUrl.pathname);
  const source = `next.server-request:${context.routeType || "unknown"}`;
  const key = fingerprint(source, message, route, stack);
  const now = new Date().toISOString();
  const cutoff = new Date(Date.now() - 60_000).toISOString();

  try {
    const db = createAdminClient();
    if (!db) return;
    const { data: existing } = await db.from("error_incidents")
      .select("id,occurrences")
      .eq("fingerprint", key)
      .gte("last_seen_at", cutoff)
      .order("last_seen_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing?.id) {
      const { error: updateError } = await db.from("error_incidents").update({
        occurrences: Number(existing.occurrences || 1) + 1,
        last_seen_at: now,
      }).eq("id", existing.id);
      if (updateError) throw updateError;
      return;
    }

    const { error: insertError } = await db.from("error_incidents").insert({
      fingerprint: key,
      source,
      severity: "error",
      message,
      stack,
      route,
      actor_discord_id: null,
      actor_username: null,
      user_agent: redactDiagnosticText(request.headers.get("user-agent") || "", 500),
      environment: process.env.NODE_ENV || "unknown",
      metadata: sanitizeDiagnosticValue({
        routerKind: context.routerKind,
        routeType: context.routeType,
        renderSource: context.renderSource,
        revalidateReason: context.revalidateReason,
        renderType: context.renderType,
        method: request.method,
      }),
      first_seen_at: now,
      last_seen_at: now,
    });
    if (insertError) throw insertError;
  } catch (captureError) {
    console.error("[Phoenix RP] Global server error capture failed", captureError);
  }
}
