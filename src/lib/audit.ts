import { createAdminClient } from "@/lib/supabase/admin";

type LogInput = {
  discordId?: string | null;
  username?: string | null;
  action: string;
  details?: Record<string, unknown>;
  page?: string;
  userAgent?: string;
};

export async function logEvent(input: LogInput) {
  try {
    const db = createAdminClient();
    if (!db) {
      console.warn("[audit] db_not_configured", JSON.stringify({ action: input.action }));
      return;
    }
    const { error } = await db.from("audit_logs").insert({
      discord_id: input.discordId ?? null,
      username: input.username ?? null,
      action: input.action,
      details: input.details ?? {},
      page: input.page ?? "",
      user_agent: input.userAgent ?? "",
    });
    if (error) {
      console.error("[audit] insert_failed", error.message, JSON.stringify({ action: input.action }));
    }
  } catch (err) {
    console.error("[audit] failed", err);
  }
}
