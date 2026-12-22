import type { createAdminClient } from "@/lib/supabase/admin";
import { WHITELIST_FORM_SEED, type ApplicationField, type ApplicationForm, type ApplicationSubmission } from "@/lib/applications";

export type ApplicationDb = NonNullable<ReturnType<typeof createAdminClient>>;

type FormRow = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  intro_en: string | null;
  intro_ar: string | null;
  fields: unknown;
  active: boolean | null;
  allowed_discord_role_ids: string[] | null;
  excluded_discord_role_ids: string[] | null;
  required_discord_role_ids: string[] | null;
  created_at: string;
  updated_at: string;
};

type SubmissionRow = {
  id: string;
  form_id: string;
  discord_id: string;
  username: string;
  answers: unknown;
  scores: unknown;
  status: "pending" | "approved" | "denied" | "on_hold";
  total_score: number | null;
  reviewer_id: string | null;
  reviewer_name: string | null;
  review_note: string | null;
  created_at: string;
  reviewed_at: string | null;
};

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function mapForm(row: FormRow): ApplicationForm {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle ?? "",
    introEn: row.intro_en ?? "",
    introAr: row.intro_ar ?? "",
    fields: Array.isArray(row.fields) ? row.fields as ApplicationField[] : [],
    active: !!row.active,
    allowedDiscordRoleIds: Array.isArray(row.allowed_discord_role_ids) ? row.allowed_discord_role_ids.filter((v): v is string => typeof v === "string") : [],
    excludedDiscordRoleIds: Array.isArray(row.excluded_discord_role_ids) ? row.excluded_discord_role_ids.filter((v): v is string => typeof v === "string") : [],
    requiredDiscordRoleIds: Array.isArray(row.required_discord_role_ids) ? row.required_discord_role_ids.filter((v): v is string => typeof v === "string") : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSubmission(row: SubmissionRow): ApplicationSubmission {
  return {
    id: row.id,
    formId: row.form_id,
    discordId: row.discord_id,
    username: row.username,
    answers: Object.fromEntries(Object.entries(asObject(row.answers)).filter(([, v]) => typeof v === "string")) as Record<string, string>,
    scores: Object.fromEntries(Object.entries(asObject(row.scores)).filter(([, v]) => typeof v === "number" && Number.isFinite(v))) as Record<string, number>,
    status: row.status,
    totalScore: typeof row.total_score === "number" ? row.total_score : row.total_score === null ? null : Number(row.total_score),
    reviewerId: row.reviewer_id,
    reviewerName: row.reviewer_name,
    reviewNote: row.review_note,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at,
  };
}

const FORM_SELECT = "id,slug,title,subtitle,intro_en,intro_ar,fields,active,allowed_discord_role_ids,excluded_discord_role_ids,required_discord_role_ids,created_at,updated_at";
const SUB_SELECT = "id,form_id,discord_id,username,answers,scores,status,total_score,reviewer_id,reviewer_name,review_note,created_at,reviewed_at";

export async function listForms(db: ApplicationDb, activeOnly = false): Promise<ApplicationForm[]> {
  let q = db.from("application_forms").select(FORM_SELECT).order("created_at", { ascending: true });
  if (activeOnly) q = q.eq("active", true);
  const res = await q;
  if (res.error) return [];
  return ((res.data ?? []) as unknown as FormRow[]).map(mapForm);
}

export async function getFormBySlug(db: ApplicationDb, slug: string, activeOnly = false): Promise<ApplicationForm | null> {
  let q = db.from("application_forms").select(FORM_SELECT).eq("slug", slug);
  if (activeOnly) q = q.eq("active", true);
  const res = await q.maybeSingle();
  if (res.error || !res.data) return null;
  return mapForm(res.data as unknown as FormRow);
}

export async function createForm(db: ApplicationDb, input: { slug: string; title: string; subtitle?: string; introEn?: string; introAr?: string }): Promise<ApplicationForm | null> {
  const res = await db.from("application_forms").insert({
    slug: input.slug,
    title: input.title,
    subtitle: input.subtitle ?? "",
    intro_en: input.introEn ?? "",
    intro_ar: input.introAr ?? "",
    fields: WHITELIST_FORM_SEED.fields, // safe default structure; editors can replace
    active: false,
    allowed_discord_role_ids: [],
    excluded_discord_role_ids: [],
    required_discord_role_ids: [],
  }).select(FORM_SELECT).maybeSingle();
  if (res.error || !res.data) return null;
  return mapForm(res.data as unknown as FormRow);
}

export async function updateForm(db: ApplicationDb, slug: string, patch: Partial<Pick<ApplicationForm, "title" | "subtitle" | "introEn" | "introAr" | "fields" | "active" | "allowedDiscordRoleIds" | "excludedDiscordRoleIds" | "requiredDiscordRoleIds">>): Promise<ApplicationForm | null> {
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.title !== undefined) payload.title = patch.title;
  if (patch.subtitle !== undefined) payload.subtitle = patch.subtitle;
  if (patch.introEn !== undefined) payload.intro_en = patch.introEn;
  if (patch.introAr !== undefined) payload.intro_ar = patch.introAr;
  if (patch.fields !== undefined) payload.fields = patch.fields;
  if (patch.active !== undefined) payload.active = patch.active;
  if (patch.allowedDiscordRoleIds !== undefined) payload.allowed_discord_role_ids = patch.allowedDiscordRoleIds;
  if (patch.excludedDiscordRoleIds !== undefined) payload.excluded_discord_role_ids = patch.excludedDiscordRoleIds;
  if (patch.requiredDiscordRoleIds !== undefined) payload.required_discord_role_ids = patch.requiredDiscordRoleIds;
  const res = await db.from("application_forms").update(payload).eq("slug", slug).select(FORM_SELECT).maybeSingle();
  if (res.error || !res.data) return null;
  return mapForm(res.data as unknown as FormRow);
}

export async function hasPendingSubmission(db: ApplicationDb, formId: string, discordId: string): Promise<boolean> {
  const res = await db
    .from("application_submissions")
    .select("id")
    .eq("form_id", formId)
    .eq("discord_id", discordId)
    .in("status", ["pending", "on_hold"])
    .maybeSingle();
  return !!res.data;
}

export async function insertSubmission(db: ApplicationDb, input: { formId: string; discordId: string; username: string; answers: Record<string, string> }): Promise<ApplicationSubmission | { error: string } | null> {
  const res = await db.from("application_submissions").insert({
    form_id: input.formId,
    discord_id: input.discordId,
    username: input.username,
    answers: input.answers,
    scores: {},
    status: "pending",
  }).select(SUB_SELECT).maybeSingle();
  if (res.error) return { error: res.error.code || res.error.message || "insert_failed" };
  if (!res.data) return null;
  return mapSubmission(res.data as unknown as SubmissionRow);
}

export async function listSubmissions(db: ApplicationDb, formId: string, status?: "pending" | "approved" | "denied" | "on_hold"): Promise<ApplicationSubmission[]> {
  let q = db.from("application_submissions").select(SUB_SELECT).eq("form_id", formId).order("created_at", { ascending: false });
  if (status) q = q.eq("status", status);
  const res = await q;
  if (res.error) return [];
  return ((res.data ?? []) as unknown as SubmissionRow[]).map(mapSubmission);
}

export async function getSubmission(db: ApplicationDb, id: string): Promise<ApplicationSubmission | null> {
  const res = await db.from("application_submissions").select(SUB_SELECT).eq("id", id).maybeSingle();
  if (res.error || !res.data) return null;
  return mapSubmission(res.data as unknown as SubmissionRow);
}

export async function saveSubmissionScores(db: ApplicationDb, id: string, patch: { scores: Record<string, number>; totalScore: number; reviewerId: string; reviewerName: string; reviewNote: string | null }): Promise<ApplicationSubmission | null> {
  const res = await db.from("application_submissions").update({
    scores: patch.scores,
    total_score: patch.totalScore,
    reviewer_id: patch.reviewerId,
    reviewer_name: patch.reviewerName,
    review_note: patch.reviewNote,
  }).eq("id", id).in("status", ["pending", "on_hold"]).select(SUB_SELECT).maybeSingle();
  if (res.error || !res.data) return null;
  return mapSubmission(res.data as unknown as SubmissionRow);
}

export async function updateSubmissionReview(db: ApplicationDb, id: string, patch: { status: "approved" | "denied" | "on_hold"; scores: Record<string, number>; totalScore: number; reviewerId: string; reviewerName: string; reviewNote: string | null }): Promise<ApplicationSubmission | null> {
  const res = await db.from("application_submissions").update({
    status: patch.status,
    scores: patch.scores,
    total_score: patch.totalScore,
    reviewer_id: patch.reviewerId,
    reviewer_name: patch.reviewerName,
    review_note: patch.reviewNote,
    reviewed_at: new Date().toISOString(),
  }).eq("id", id).select(SUB_SELECT).maybeSingle();
  if (res.error || !res.data) return null;
  return mapSubmission(res.data as unknown as SubmissionRow);
}

export async function listFormCounts(db: ApplicationDb): Promise<Record<string, { pending: number; approved: number; denied: number; on_hold: number }>> {
  const res = await db.from("application_submissions").select("form_id,status");
  const out: Record<string, { pending: number; approved: number; denied: number; on_hold: number }> = {};
  if (res.error) return out;
  for (const row of (res.data ?? []) as Array<{ form_id: string; status: "pending" | "approved" | "denied" | "on_hold" }>) {
    const bucket = out[row.form_id] ?? { pending: 0, approved: 0, denied: 0, on_hold: 0 };
    if (row.status === "pending" || row.status === "approved" || row.status === "denied" || row.status === "on_hold") bucket[row.status] += 1;
    out[row.form_id] = bucket;
  }
  return out;
}
