import { createAdminClient } from "@/lib/supabase/admin";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { sendBrowserPush } from "@/lib/application-notifications";

export async function notifyDeploymentFailure(job: { state?: string; updatedAt?: string; message?: string }) {
  if (job.state !== "failed") return;
  const db = createAdminClient();
  if (!db) return;
  const key = job.updatedAt || "unknown";
  const kind = "deployment_failed:" + key;
  const { data: existing } = await db.from("notifications").select("id").eq("kind", kind).limit(1);
  if (existing?.length) return;
  const { data: profiles } = await db.from("profiles").select("discord_id");
  const ids = [...new Set((profiles ?? []).map((row: { discord_id: string }) => row.discord_id).filter(Boolean))];
  const recipients = (await Promise.all(ids.map(async (discordId) => {
    try {
      const access = await getUserAccess(discordId);
      return isOwner(discordId) || access.permissions.includes(PERMISSIONS.UPDATES_MANAGE) ? discordId : null;
    } catch { return isOwner(discordId) ? discordId : null; }
  }))).filter((value): value is string => Boolean(value));
  if (!recipients.length) return;
  const rows = recipients.map((discord_id) => ({
    discord_id,
    title: "Phoenix RP deployment failed",
    body: "The latest production update failed and the previous application version was restored where possible. Open deployment logs to inspect the failure.",
    link: "/staff/updates/logs",
    kind,
  }));
  const { error } = await db.from("notifications").insert(rows);
  if (!error) await sendBrowserPush(db, rows);
}
