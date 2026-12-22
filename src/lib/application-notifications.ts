import { createAdminClient } from "@/lib/supabase/admin";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";

export async function notifyApplicationStaff(formTitle: string, slug: string, submissionId: string, applicant: string) {
  const db = createAdminClient();
  if (!db) return;
  const { data: profiles } = await db.from("profiles").select("discord_id");
  const ids = [...new Set((profiles ?? []).map((row: { discord_id: string }) => row.discord_id).filter(Boolean))];
  const recipients = (await Promise.all(ids.map(async (id) => {
    try {
      const access = await getUserAccess(id);
      return access.permissions.includes(PERMISSIONS.PANEL_ACCESS) &&
        access.permissions.some((p) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_VIEW, PERMISSIONS.APPLICATIONS_REVIEW].includes(p as typeof PERMISSIONS.APPLICATIONS_MANAGE)) ? id : null;
    } catch { return null; }
  }))).filter((id): id is string => Boolean(id));
  if (!recipients.length) return;
  const rows = recipients.map((discord_id) => ({
    discord_id, title: "New application submitted",
    body: `${applicant} submitted ${formTitle}. It is waiting for staff review.`,
    link: `/staff/applications/${slug}/submissions`,
    kind: `application_submitted:${submissionId}`,
  }));
  await db.from("notifications").upsert(rows, { onConflict: "discord_id,kind", ignoreDuplicates: true });
}

export async function notifyApplicant(discordId: string, status: "approved" | "denied" | "on_hold", formTitle: string, submissionId: string, note?: string | null) {
  const db = createAdminClient();
  if (!db) return;
  const copy = status === "approved"
    ? { title: "Your application was approved", body: `Your ${formTitle} application has been approved.` }
    : status === "denied"
      ? { title: "Your application was not approved", body: `Your ${formTitle} application was declined.` }
      : { title: "Your application is on hold", body: `Your ${formTitle} application is on hold while staff follow up with you.` };
  await db.from("notifications").upsert([{
    discord_id: discordId, title: copy.title,
    body: note ? `${copy.body} Staff note: ${note.slice(0, 300)}` : copy.body,
    link: "/profile", kind: `application_status:${submissionId}:${status}`,
  }], { onConflict: "discord_id,kind", ignoreDuplicates: true });
}
