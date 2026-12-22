import { createAdminClient } from "@/lib/supabase/admin";
import * as webpush from "web-push";
import { decryptString } from "@/lib/crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile } from "node:fs/promises";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { notifyDeploymentFailure } from "@/lib/update-failure-notifications";

const SHA_PATTERN = /^[a-f0-9]{40}$/;
const run = promisify(execFile);
let lastSyncAt = 0;
let syncInFlight: Promise<void> | null = null;
const inFlight = new Map<string, Promise<unknown>>();

async function publish(kind: string, title: string, body: string, link: string, audience: "staff" | "everyone"): Promise<boolean> {
  const db = createAdminClient();
  if (!db) return false;
  const { data: profiles, error } = await db.from("profiles").select("discord_id");
  if (error || !profiles?.length) return false;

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
  if (!recipients.length) return false;

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@phoenixrp.online";

  let insertedAny = false;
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
    if (!rows.length) continue;

    const { error: insertError } = await db.from("notifications").insert(rows);
    if (insertError) continue;
    insertedAny = true;
    if (!publicKey || !privateKey) continue;

    // Browser push is best-effort; the in-app inbox remains the durable source.
    try {
      webpush.setVapidDetails(subject, publicKey, privateKey);
      const newRecipients = rows.map((row) => row.discord_id);
      const { data: subscriptions } = await db
        .from("push_subscriptions")
        .select("discord_id,endpoint,p256dh_enc,auth_enc")
        .in("discord_id", newRecipients);
      for (const subscription of (subscriptions ?? []) as {
        discord_id: string; endpoint: string; p256dh_enc: string; auth_enc: string;
      }[]) {
        try {
          await webpush.sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: {
                p256dh: decryptString(subscription.p256dh_enc),
                auth: decryptString(subscription.auth_enc),
              },
            },
            JSON.stringify({ title, body, url: link }),
          );
        } catch (error) {
          const statusCode = (error as { statusCode?: number }).statusCode;
          if (statusCode === 404 || statusCode === 410) {
            await db.from("push_subscriptions").delete().eq("endpoint", subscription.endpoint);
          }
        }
      }
    } catch {
      // Push delivery must never prevent the in-app notification from being stored.
    }
  }
  return insertedAny;
}

function once(key: string, task: () => Promise<unknown>) {
  const current = inFlight.get(key);
  if (current) return current;
  const pending = task().finally(() => inFlight.delete(key));
  inFlight.set(key, pending);
  return pending;
}

const STAFF_RELEASE_REMINDER_MS = 24 * 60 * 60 * 1000;
const STAFF_RELEASE_GLOBAL_COOLDOWN_MS = 15 * 60 * 1000;

async function notifyStaffReleaseAvailable(sha: string, commitCount: number) {
  if (!SHA_PATTERN.test(sha)) return;
  const db = createAdminClient();
  if (!db) return;
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const { data: state } = await db.from("release_notification_state").select("release_sha,last_notified_at,notification_count,resolved_at").eq("release_sha", sha).maybeSingle();
  if (state?.resolved_at) return;
  const lastNotifiedAt = state?.last_notified_at ? new Date(state.last_notified_at).getTime() : 0;
  if (state && now - lastNotifiedAt < STAFF_RELEASE_REMINDER_MS) return;
  const { data: throttle } = await db.from("release_notification_throttle").select("last_dispatched_at").eq("id", true).maybeSingle();
  const lastGlobalDispatch = throttle?.last_dispatched_at ? new Date(throttle.last_dispatched_at).getTime() : 0;
  if (now - lastGlobalDispatch < STAFF_RELEASE_GLOBAL_COOLDOWN_MS) return;
  const reminderNumber = Number(state?.notification_count || 0) + 1;
  const title = reminderNumber === 1 ? "A new Phoenix RP update is ready for review" : "Reminder: a Phoenix RP update is still awaiting approval";
  const body = reminderNumber === 1 ? "There are " + commitCount + " new commit(s) waiting for staff review. Open the Staff Update Center to review the changes. Nothing goes live until the owner approves it." : "This release is still waiting for owner action after 24 hours. Open the Staff Update Center to review or approve the pending update. Nothing has been deployed automatically.";
  const published = await publish("release_available:" + sha + ":reminder:" + reminderNumber, title, body, "/staff/updates", "staff");
  if (!published) return;
  await db.from("release_notification_state").upsert({ release_sha: sha, last_notified_at: nowIso, notification_count: reminderNumber, resolved_at: null, updated_at: nowIso }, { onConflict: "release_sha" });
  await db.from("release_notification_throttle").upsert({ id: true, last_dispatched_at: nowIso }, { onConflict: "id" });
}

export function notifyEveryoneReleaseDeployed(sha: string) {
  if (!SHA_PATTERN.test(sha)) return Promise.resolve();
  return once("everyone:" + sha, () => publish(
    "release_deployed:" + sha,
    "The city just got an upgrade!",
    "Phoenix RP has been updated successfully. The latest improvements are now live—come take a look.",
    "/changelog",
    "everyone",
  ));
}


/**
 * Called by the signed-in notification inbox. It checks GitHub read-only for a
 * new main commit and checks the updater's final status. It never starts a deploy.
 * The process-wide throttle prevents every visitor request from fetching GitHub.
 */
export function syncUpdateNotifications() {
  if (syncInFlight) return syncInFlight;
  if (Date.now() - lastSyncAt < 30000) return Promise.resolve();

  syncInFlight = (async () => {
    lastSyncAt = Date.now();
    try {
      const cwd = process.cwd();
      await run("git", ["fetch", "--quiet", "origin", "+refs/heads/main:refs/remotes/origin/main"], {
        cwd,
        timeout: 15000,
        maxBuffer: 1024 * 1024,
      });
      const [{ stdout: remoteShaRaw }, { stdout: behindRaw }] = await Promise.all([
        run("git", ["rev-parse", "origin/main"], { cwd, timeout: 10000 }),
        run("git", ["rev-list", "--count", "HEAD..origin/main"], { cwd, timeout: 10000 }),
      ]);
      const remoteSha = remoteShaRaw.trim();
      const behind = Number(behindRaw.trim());
      const db = createAdminClient();
      if (behind > 0 && SHA_PATTERN.test(remoteSha)) {
        if (db) await db.from("release_notification_state").update({ resolved_at: new Date().toISOString(), updated_at: new Date().toISOString() }).is("resolved_at", null).neq("release_sha", remoteSha);
        const job = JSON.parse(await readFile("/var/lib/phoenix-rp-updater/status.json", "utf8").catch(() => "{}"));
        if (job?.state === "queued" || job?.state === "running") {
          if (db) await db.from("release_notification_state").update({ resolved_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("release_sha", remoteSha).is("resolved_at", null);
        } else {
          await notifyStaffReleaseAvailable(remoteSha, behind);
        }
      } else if (db) {
        await db.from("release_notification_state").update({ resolved_at: new Date().toISOString(), updated_at: new Date().toISOString() }).is("resolved_at", null);
      }
    } catch {
      // Notification discovery is best-effort and must never affect site access.
    }

    try {
      const status = JSON.parse(await readFile("/var/lib/phoenix-rp-updater/status.json", "utf8"));
      await notifyDeploymentFailure(status);
      if (status?.state === "success") {
        const { stdout } = await run("git", ["rev-parse", "HEAD"], {
          cwd: process.cwd(),
          timeout: 10000,
        });
        await notifyEveryoneReleaseDeployed(stdout.trim());
      }
    } catch {
      // The updater may not be installed in local development; ignore missing state.
    }
  })().finally(() => {
    syncInFlight = null;
  });
  return syncInFlight;
}
