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
      console.log("[audit]", JSON.stringify(input));
      return;
    }
    await db.from("audit_logs").insert({
      discord_id: input.discordId ?? null,
      username: input.username ?? null,
      action: input.action,
      details: input.details ?? {},
      page: input.page ?? "",
      user_agent: input.userAgent ?? "",
    });
  } catch (err) {
    console.error("[audit] failed", err);
  }
}
