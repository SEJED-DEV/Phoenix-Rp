import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateApplicationAnswers } from "@/lib/applications";
import { getFormBySlug, insertSubmission } from "@/lib/applications-db";
import { checkApplyEligibility } from "@/lib/applications-access";
import { logEvent } from "@/lib/audit";
import { notifyApplicationStaff, notifyApplicant } from "@/lib/application-notifications";

type Ctx = { params: Promise<{ slug: string }> };

async function readJsonLimited(request: Request, maxBytes: number): Promise<{ ok: true; value: unknown } | { ok: false }> {
  const reader = request.body?.getReader();
  if (!reader) return { ok: true, value: {} };
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return { ok: false };
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(bytes)) as unknown };
  } catch {
    return { ok: true, value: {} };
  }
}

export async function POST(request: Request, context: Ctx) {
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const { slug } = await context.params;
  const form = await getFormBySlug(db, slug, true);
  if (!form) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const session = await getSession();
  const eligibility = await checkApplyEligibility(db, form, session);
  if (!eligibility.ok) {
    const status = eligibility.reason === "login_required" ? 401
      : eligibility.reason === "ineligible_role" ? 403
      : eligibility.reason === "already_applied" ? 409
      : eligibility.reason === "discord_lookup_failed" ? 502
      : 503;
    return NextResponse.json({ error: eligibility.reason, message: eligibility.message }, { status });
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 256 * 1024) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  const parsedBody = await readJsonLimited(request, 256 * 1024);
  if (!parsedBody.ok) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  const body = parsedBody.value;
  const parsed = validateApplicationAnswers(form, body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const result = await insertSubmission(db, {
    formId: form.id,
    discordId: session!.userId,
    username: session!.username || session!.userId,
    answers: parsed.answers,
  });

  if (result && "error" in result) {
    if (result.error === "23505") return NextResponse.json({ error: "already_applied", message: "You already have a pending application for this form." }, { status: 409 });
    return NextResponse.json({ error: "insert_failed" }, { status: 400 });
  }
  if (!result) return NextResponse.json({ error: "insert_failed" }, { status: 400 });

  await logEvent({
    discordId: session!.userId,
    username: session!.username,
    action: "application.submit",
    details: { slug: form.slug, formId: form.id, submissionId: result.id },
    page: `/apply/${form.slug}`,
    userAgent: request.headers.get("user-agent") || "",
  });

  await Promise.all([
    notifyApplicationStaff(form.title, form.slug, result.id, session!.username || session!.userId),
    notifyApplicant(session!.userId, "submitted", form.title, result.id),
  ]);

  return NextResponse.json({ ok: true, id: result.id }, { status: 201 });
}
