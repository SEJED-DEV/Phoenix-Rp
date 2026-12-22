import { createAdminClient } from "@/lib/supabase/admin";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";

const SHA_PATTERN = /^[a-f0-9]{40}$/;
const inFlight = new Map<string, Promise<void>>();

async function publish(kind: string, title: string, body: string, link: string, audience: "staff" | "everyone") {
  const db = createAdminClient();
  if (!db) return;
  const { data: profiles, error } = await db.from("profiles").select("discord_id");
  if (error || !profiles?.length) return;

  let recipients = [...new Set(profiles.map((row: { discord_id: string }) => row.discord_id).filter(Boolean))];
  if (audience === "staff") {
    const accessRows = await Promise.all(recipients.map(async (discordId) => {
      try {
        const access = await getUserAccess(discordId);
        return access.permissions.includes(PERMISSIONS.PANEL_ACCESS) ? discordId : null;
      } catch {
        return null;
      }
    }));
    recipients = accessRows.filter((id): id is string => Boolean(id));
  }
  if (!recipients.length) return;

  for (let offset = 0; offset < recipients.length; offset += 200) {
    const batch = recipients.slice(offset, offset + 200);
    const { data: existing, error: lookupError } = await db
      .from("notifications")
      .select("discord_id")
      .eq("kind", kind)
      .in("discord_id", batch);
    if (lookupError) continue;
    const alreadyNotified = new Set((existing ?? []).map((row: { discord_id: string }) => row.discord_id));
    const rows = batch
      .filter((discordId) => !alreadyNotified.has(discordId))
      .map((discord_id) => ({ discord_id, title, body, link, kind }));
    if (rows.length) await db.from("notifications").insert(rows);
  }
}

function once(key: string, task: () => Promise<void>) {
  const current = inFlight.get(key);
  if (current) return current;
  const pending = task().finally(() => inFlight.delete(key));
  inFlight.set(key, pending);
  return pending;
}

export function notifyStaffReleaseAvailable(sha: string, commitCount: number) {
  if (!SHA_PATTERN.test(sha)) return Promise.resolve();
  return once("staff:" + sha, () => publish(
    "release_available:" + sha,
    "Phoenix RP update awaiting approval",
    commitCount + " new commit(s) are ready for review. Production will not change until the owner approves the release.",
    "/staff/updates",
    "staff",
  ));
}

export function notifyEveryoneReleaseDeployed(sha: string) {
  if (!SHA_PATTERN.test(sha)) return Promise.resolve();
  return once("everyone:" + sha, () => publish(
    "release_deployed:" + sha,
    "A new Phoenix RP update is live",
    "The latest update has been deployed successfully. The site is back online with the newest changes.",
    "/",
    "everyone",
  ));
}
