import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireApplicationManage } from "@/lib/staff/application-access";
import { getFormBySlug, listSubmissions } from "@/lib/applications-db";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(request: Request, context: Ctx) {
  const gate = await requireApplicationManage(request);
  if (!gate.ok) return gate.response;
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const { slug } = await context.params;
  const form = await getFormBySlug(db, slug);
  if (!form) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const status = new URL(request.url).searchParams.get("status");
  const filter = status === "pending" || status === "approved" || status === "denied" ? status : undefined;
  const submissions = await listSubmissions(db, form.id, filter);
  return NextResponse.json({ form, submissions });
}
