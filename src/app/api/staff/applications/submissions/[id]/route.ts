import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireApplicationPermission } from "@/lib/staff/application-access";
import { ALL_PERMISSIONS, getLockedOwnerDiscordId, PERMISSIONS } from "@/lib/staff/constants";
import { getSubmission, saveSubmissionScores, updateSubmissionReview } from "@/lib/applications-db";
import { validateReviewInput, type ApplicationField, type ApplicationForm } from "@/lib/applications";
import { logEvent } from "@/lib/audit";
import { notifyApplicant } from "@/lib/application-notifications";

type Ctx = { params: Promise<{ id: string }> };

type FormRow = {
  id: string; slug: string; title: string; subtitle: string | null; intro_en: string | null; intro_ar: string | null;
  fields: unknown; active: boolean | null; allowed_discord_role_ids: string[] | null;
  excluded_discord_role_ids: string[] | null; required_discord_role_ids: string[] | null;
  created_at: string; updated_at: string;
};

function mapForm(row: FormRow): ApplicationForm {
  return {
    id: row.id, slug: row.slug, title: row.title, subtitle: row.subtitle ?? "", introEn: row.intro_en ?? "", introAr: row.intro_ar ?? "",
    fields: Array.isArray(row.fields) ? (row.fields as ApplicationField[]) : [],
    active: !!row.active,
    allowedDiscordRoleIds: Array.isArray(row.allowed_discord_role_ids) ? row.allowed_discord_role_ids.filter((v): v is string => typeof v === "string") : [],
    excludedDiscordRoleIds: Array.isArray(row.excluded_discord_role_ids) ? row.excluded_discord_role_ids.filter((v): v is string => typeof v === "string") : [],
    requiredDiscordRoleIds: Array.isArray(row.required_discord_role_ids) ? row.required_discord_role_ids.filter((v): v is string => typeof v === "string") : [],
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

export async function PATCH(request: Request, context: Ctx) {
  const gate = await requireApplicationPermission(request, PERMISSIONS.APPLICATIONS_REVIEW);
  if (!gate.ok) return gate.response;
  const reviewerAccess = gate.access;
  if (!reviewerAccess) return NextResponse.json({ error: "reviewer_access_unavailable" }, { status: 503 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const { id } = await context.params;
  const submission = await getSubmission(db, id);
  if (!submission) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const formRes = await db
    .from("application_forms")
    .select("id,slug,title,subtitle,intro_en,intro_ar,fields,active,allowed_discord_role_ids,excluded_discord_role_ids,required_discord_role_ids,created_at,updated_at")
    .eq("id", submission.formId)
    .maybeSingle();
  if (formRes.error || !formRes.data) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const form = mapForm(formRes.data as unknown as FormRow);

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

  if (body.action === "save_scores") {
    if (submission.status !== "pending" && submission.status !== "on_hold") {
      return NextResponse.json({ error: "submission_already_decided" }, { status: 409 });
    }
    const rawScores = body.scores && typeof body.scores === "object" && !Array.isArray(body.scores)
      ? body.scores as Record<string, unknown>
      : {};
    const scores: Record<string, number> = {};
    for (const field of form.fields) {
      const raw = rawScores[field.key];
      const score = typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
      scores[field.key] = Math.min(Math.max(0, Math.round(score * 100) / 100), Math.max(0, field.points));
    }
    const totalScore = form.fields.reduce((sum, field) => sum + scores[field.key], 0);
    const reviewNote = typeof body.reviewNote === "string" ? body.reviewNote.trim().slice(0, 2000) || null : null;
    const saved = await saveSubmissionScores(db, id, {
      scores,
      totalScore: Math.round(totalScore * 100) / 100,
      reviewerId: gate.session.userId,
      reviewerName: gate.session.username || gate.session.userId,
      reviewNote,
    });
    if (!saved) return NextResponse.json({ error: "score_save_failed" }, { status: 409 });
    await logEvent({
      discordId: gate.session.userId,
      username: gate.session.username,
      action: "application.submission.scores_saved",
      details: { submissionId: id, formId: form.id, slug: form.slug, totalScore: saved.totalScore },
      page: "/staff/applications",
      userAgent: gate.userAgent,
    });
    return NextResponse.json({ submission: saved, saved: true });
  }

  const parsed = validateReviewInput(form, body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  // Applicants may never review their own submission, including Owner accounts.
  if (submission.discordId === gate.session.userId) {
    return NextResponse.json({ error: "self_review_forbidden", message: "You cannot review your own application." }, { status: 403 });
  }

  // Approval requires a real server-calculated rubric score of at least 70.
  if (parsed.status === "approved" && parsed.totalScore < 70) {
    return NextResponse.json({ error: "minimum_score_required", minimumScore: 70, actualScore: parsed.totalScore, message: "Applications need a score of at least 70/100 to be approved." }, { status: 400 });
  }

  // A staff applicant can only be approved by a reviewer holding every defined staff permission.
  if (parsed.status === "approved") {
    const applicantRoles = await db.from("staff_user_roles")
      .select("staff_roles(is_active,staff_role_permissions(permission_key))")
      .eq("discord_id", submission.discordId);
    if (applicantRoles.error) {
      return NextResponse.json({ error: "applicant_staff_check_unavailable", message: "The applicant's staff status could not be verified. Please retry after the staff directory is available." }, { status: 503 });
    }
    const roleRows = (applicantRoles.data ?? []) as unknown as Array<{ staff_roles: { is_active?: boolean | null; staff_role_permissions?: Array<{ permission_key: string }> | null } | null }>;
    const applicantIsStaff = submission.discordId === getLockedOwnerDiscordId() || roleRows.some((row) =>
      row.staff_roles?.is_active !== false && (row.staff_roles?.staff_role_permissions ?? []).some((permission) => permission.permission_key === PERMISSIONS.PANEL_ACCESS)
    );
    if (applicantIsStaff) {
      const reviewerIsAdmin = gate.session.userId === getLockedOwnerDiscordId() || reviewerAccess.roles.some((role) => /admin/i.test(role.name));
      const reviewerHasFullPermissions = reviewerIsAdmin && ALL_PERMISSIONS.every((permission) => reviewerAccess.permissions.includes(permission));
      if (!reviewerHasFullPermissions) {
        return NextResponse.json({ error: "full_permissions_required_for_staff_applicant", message: "Only an administrator with every staff permission can approve an application submitted by a staff member." }, { status: 403 });
      }
    }
  }

  const updated = await updateSubmissionReview(db, id, {
    status: parsed.status,
    scores: parsed.scores,
    totalScore: parsed.totalScore,
    reviewerId: gate.session.userId,
    reviewerName: gate.session.username || gate.session.userId,
    reviewNote: parsed.reviewNote,
  });
  if (!updated) return NextResponse.json({ error: "update_failed" }, { status: 400 });

  await notifyApplicant(updated.discordId, parsed.status, form.title, updated.id, parsed.reviewNote);

  let discordDmSent = false;
  if (body.sendDiscordDm === true) {
    const message = typeof body.discordMessage === "string" ? body.discordMessage.trim().slice(0, 1800) : "";
    if (message && process.env.DISCORD_BOT_TOKEN) {
      try {
        const headers = { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`, "Content-Type": "application/json" };
        const channelResponse = await fetch("https://discord.com/api/v10/users/@me/channels", {
          method: "POST", headers, body: JSON.stringify({ recipient_id: updated.discordId }),
        });
        if (channelResponse.ok) {
          const channel = await channelResponse.json() as { id?: string };
          if (channel.id) {
            const dmResponse = await fetch(`https://discord.com/api/v10/channels/${channel.id}/messages`, {
              method: "POST", headers, body: JSON.stringify({ content: message, allowed_mentions: { parse: [] } }),
            });
            discordDmSent = dmResponse.ok;
          }
        }
      } catch { discordDmSent = false; }
    }
  }

  await logEvent({
    discordId: gate.session.userId,
    username: gate.session.username,
    action: "application.submission.review",
    details: { submissionId: id, formId: form.id, slug: form.slug, status: parsed.status, totalScore: parsed.totalScore },
    page: "/staff/applications",
    userAgent: gate.userAgent,
  });

  return NextResponse.json({ submission: updated, discordDmSent, discordDmError: body.sendDiscordDm === true && !discordDmSent ? "Could not send the Discord DM. Check the bot token and the applicant privacy settings." : null });
}
