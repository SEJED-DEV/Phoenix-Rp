import type { ApplicationForm } from "@/lib/applications";
import { hasPendingSubmission, type ApplicationDb } from "@/lib/applications-db";
import { fetchDiscordMemberRoleIds } from "@/lib/discord-members";

export type ApplyEligibility =
  | { ok: true }
  | { ok: false; reason: "login_required" | "ineligible_role" | "already_applied" | "discord_lookup_failed" | "unavailable"; message: string };

export async function checkApplyEligibility(
  db: ApplicationDb,
  form: ApplicationForm | null,
  session: { userId: string } | null
): Promise<ApplyEligibility> {
  if (!form || !form.active) {
    return { ok: false, reason: "unavailable", message: "This application is not available right now." };
  }
  if (!session?.userId) {
    return { ok: false, reason: "login_required", message: "Log in with Discord to apply." };
  }

  const pending = await hasPendingSubmission(db, form.id, session.userId);
  if (pending) {
    return { ok: false, reason: "already_applied", message: "You already have a pending application for this form." };
  }

  const allowed = form.allowedDiscordRoleIds ?? [];
  const excluded = form.excludedDiscordRoleIds ?? [];
  const required = form.requiredDiscordRoleIds ?? [];
  if (!allowed.length && !excluded.length && !required.length) return { ok: true };

  const lookup = await fetchDiscordMemberRoleIds(session.userId);
  if (!lookup.ok) {
    return {
      ok: false,
      reason: "discord_lookup_failed",
      message: "We could not confirm your Discord roles right now. Please try again in a moment.",
    };
  }

  const memberRoles = new Set(lookup.roleIds);
  if (excluded.some((id) => memberRoles.has(id))) {
    return { ok: false, reason: "ineligible_role", message: "One of your Discord roles is not permitted to apply for this application." };
  }
  if (allowed.length && !allowed.some((id) => memberRoles.has(id))) {
    return { ok: false, reason: "ineligible_role", message: "Your Discord account does not have an eligible role for this application." };
  }
  if (required.some((id) => !memberRoles.has(id))) {
    return { ok: false, reason: "ineligible_role", message: "Your Discord account is missing a role required for this application." };
  }

  return { ok: true };
}
