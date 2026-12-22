import { createAdminClient } from "@/lib/supabase/admin";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import * as webpush from "web-push";
import { decryptString } from "@/lib/crypto";

export type NoticeRow = { discord_id: string; title: string; body: string; link: string; kind: string };

export async function sendBrowserPush(db: NonNullable<ReturnType<typeof createAdminClient>>, rows: NoticeRow[]) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey || !rows.length) return;
  try {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@phoenixrp.online", publicKey, privateKey);
    const { data: subscriptions } = await db.from("push_subscriptions").select("discord_id,endpoint,p256dh_enc,auth_enc").in("discord_id", [...new Set(rows.map((row) => row.discord_id))]);
    for (const sub of (subscriptions ?? []) as { discord_id: string; endpoint: string; p256dh_enc: string; auth_enc: string }[]) {
      const notice = rows.find((row) => row.discord_id === sub.discord_id);
      if (!notice) continue;
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: decryptString(sub.p256dh_enc), auth: decryptString(sub.auth_enc) } }, JSON.stringify({ title: notice.title, body: notice.body, url: notice.link }));
      } catch (error) {
        const code = (error as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      }
    }
  } catch { /* durable inbox notifications must not depend on browser push */ }
}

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
  const { data: existing } = await db.from("notifications").select("discord_id").eq("kind", rows[0].kind).in("discord_id", recipients);
  const sent = new Set((existing ?? []).map((row: { discord_id: string }) => row.discord_id));
  const pending = rows.filter((row) => !sent.has(row.discord_id));
  if (pending.length) {
    const { error } = await db.from("notifications").insert(pending);
    if (!error) await sendBrowserPush(db, pending);
  }
}

export async function notifyApplicant(discordId: string, status: "submitted" | "approved" | "denied" | "on_hold", formTitle: string, submissionId: string, note?: string | null) {
  const db = createAdminClient();
  if (!db) return;
  const copy = status === "submitted"
    ? { title: "Application submitted", body: `Your ${formTitle} application was submitted successfully and is waiting for staff review.` }
    : status === "approved"
    ? { title: "Your application was approved", body: `Your ${formTitle} application has been approved.` }
    : status === "denied"
      ? { title: "Your application was not approved", body: `Your ${formTitle} application was declined.` }
      : { title: "Your application is on hold", body: `Your ${formTitle} application is on hold while staff follow up with you.` };
  const kind = "application_status:" + submissionId + ":" + status;
  const { data: existing } = await db.from("notifications").select("id").eq("discord_id", discordId).eq("kind", kind).limit(1);
  if (existing?.length) return;
  await db.from("notifications").insert([{
    discord_id: discordId, title: copy.title,
    body: note ? `${copy.body} Staff note: ${note.slice(0, 300)}` : copy.body,
    link: "/profile", kind,
  }]);
}
