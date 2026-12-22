import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchDiscordMemberRoleIds } from "@/lib/discord-members";

describe("fetchDiscordMemberRoleIds", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.DISCORD_BOT_TOKEN;
    delete process.env.DISCORD_GUILD_ID;
  });

  it("returns guild role IDs for a member", async () => {
    process.env.DISCORD_BOT_TOKEN = "token";
    process.env.DISCORD_GUILD_ID = "guild";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ roles: ["111", "222", "111"] }),
    }));
    expect(await fetchDiscordMemberRoleIds("123")).toEqual({ ok: true, roleIds: ["111", "222"] });
  });

  it("fails closed when Discord is unavailable", async () => {
    process.env.DISCORD_BOT_TOKEN = "token";
    process.env.DISCORD_GUILD_ID = "guild";
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await fetchDiscordMemberRoleIds("123")).toEqual({ ok: false, error: "discord_request_failed" });
  });
});
