import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireApplicationAnyPermission, requireApplicationPermission } from "@/lib/staff/application-access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createForm, listFormCounts, listForms } from "@/lib/applications-db";
import { logEvent } from "@/lib/audit";

function cleanSlug(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) : "";
}

export async function GET(request: Request) {
  const gate = await requireApplicationAnyPermission(request, [PERMISSIONS.APPLICATIONS_VIEW, PERMISSIONS.APPLICATIONS_REVIEW, PERMISSIONS.APPLICATIONS_QUESTIONS, PERMISSIONS.APPLICATIONS_ELIGIBILITY, PERMISSIONS.APPLICATIONS_FORMS]);
  if (!gate.ok) return gate.response;
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const [forms, counts] = await Promise.all([listForms(db), listFormCounts(db)]);
  return NextResponse.json({
    forms: forms.map((form) => ({ ...form, counts: counts[form.id] ?? { pending: 0, approved: 0, denied: 0 } })),
  });
}

export async function POST(request: Request) {
  const gate = await requireApplicationPermission(request, PERMISSIONS.APPLICATIONS_FORMS);
  if (!gate.ok) return gate.response;
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const body = (await request.json().catch(() => ({}))) as { slug?: unknown; title?: unknown; subtitle?: unknown; introEn?: unknown; introAr?: unknown };
  const slug = cleanSlug(body.slug);
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  if (!slug || !title) return NextResponse.json({ error: "invalid_form" }, { status: 400 });

  const form = await createForm(db, {
    slug,
    title,
    subtitle: typeof body.subtitle === "string" ? body.subtitle.trim().slice(0, 200) : "",
    introEn: typeof body.introEn === "string" ? body.introEn.trim().slice(0, 4000) : "",
    introAr: typeof body.introAr === "string" ? body.introAr.trim().slice(0, 4000) : "",
  });
  if (!form) return NextResponse.json({ error: "create_failed" }, { status: 400 });

  await logEvent({
    discordId: gate.session.userId,
    username: gate.session.username,
    action: "application.form.create",
    details: { slug: form.slug, formId: form.id },
    page: "/staff/applications",
    userAgent: gate.userAgent,
  });

  return NextResponse.json({ form }, { status: 201 });
}
