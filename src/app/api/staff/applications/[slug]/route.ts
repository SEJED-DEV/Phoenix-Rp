import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireApplicationManage } from "@/lib/staff/application-access";
import { getFormBySlug, updateForm } from "@/lib/applications-db";
import { validateApplicationFields } from "@/lib/applications";
import { logEvent } from "@/lib/audit";

type Ctx = { params: Promise<{ slug: string }> };

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string" && v.trim().length > 0 && v.length <= 64);
}

export async function GET(request: Request, context: Ctx) {
  const gate = await requireApplicationManage(request);
  if (!gate.ok) return gate.response;
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const { slug } = await context.params;
  const form = await getFormBySlug(db, slug);
  if (!form) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ form });
}

export async function PATCH(request: Request, context: Ctx) {
  const gate = await requireApplicationManage(request);
  if (!gate.ok) return gate.response;
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const { slug } = await context.params;
  const existing = await getFormBySlug(db, slug);
  if (!existing) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const patch: Parameters<typeof updateForm>[2] = {};

  if ("title" in body) {
    if (typeof body.title !== "string" || !body.title.trim()) return NextResponse.json({ error: "invalid_form" }, { status: 400 });
    patch.title = body.title.trim().slice(0, 120);
  }
  if ("subtitle" in body) {
    if (typeof body.subtitle !== "string") return NextResponse.json({ error: "invalid_form" }, { status: 400 });
    patch.subtitle = body.subtitle.trim().slice(0, 200);
  }
  if ("introEn" in body) {
    if (typeof body.introEn !== "string") return NextResponse.json({ error: "invalid_form" }, { status: 400 });
    patch.introEn = body.introEn.trim().slice(0, 4000);
  }
  if ("introAr" in body) {
    if (typeof body.introAr !== "string") return NextResponse.json({ error: "invalid_form" }, { status: 400 });
    patch.introAr = body.introAr.trim().slice(0, 4000);
  }
  if ("active" in body) {
    if (typeof body.active !== "boolean") return NextResponse.json({ error: "invalid_form" }, { status: 400 });
    patch.active = body.active;
  }
  if ("allowedDiscordRoleIds" in body) {
    if (!isStringArray(body.allowedDiscordRoleIds)) return NextResponse.json({ error: "invalid_form" }, { status: 400 });
    patch.allowedDiscordRoleIds = [...new Set(body.allowedDiscordRoleIds.map((v) => v.trim()))].slice(0, 100);
  }
  if ("excludedDiscordRoleIds" in body) {
    if (!isStringArray(body.excludedDiscordRoleIds)) return NextResponse.json({ error: "invalid_form" }, { status: 400 });
    patch.excludedDiscordRoleIds = [...new Set(body.excludedDiscordRoleIds.map((v) => v.trim()))].slice(0, 100);
  }
  if ("requiredDiscordRoleIds" in body) {
    if (!isStringArray(body.requiredDiscordRoleIds)) return NextResponse.json({ error: "invalid_form" }, { status: 400 });
    patch.requiredDiscordRoleIds = [...new Set(body.requiredDiscordRoleIds.map((v) => v.trim()))].slice(0, 100);
  }
  if ("fields" in body) {
    const parsed = validateApplicationFields(body.fields);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    patch.fields = parsed.fields;
  }
  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "invalid_form" }, { status: 400 });

  const form = await updateForm(db, slug, patch);
  if (!form) return NextResponse.json({ error: "update_failed" }, { status: 400 });

  await logEvent({
    discordId: gate.session.userId,
    username: gate.session.username,
    action: "application.form.update",
    details: { slug: form.slug, formId: form.id, keys: Object.keys(patch) },
    page: "/staff/applications",
    userAgent: gate.userAgent,
  });

  return NextResponse.json({ form });
}
