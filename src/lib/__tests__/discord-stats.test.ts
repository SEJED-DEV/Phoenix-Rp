import { describe, expect, it } from "vitest";
import { emptyGuildStats, normalizeGuildStats } from "../discord-stats";

describe("emptyGuildStats", () => {
  it("returns safe zeroed stats", () => {
    expect(emptyGuildStats()).toEqual({
      available: false,
      name: "Discord server",
      members: 0,
      online: 0,
      roles: 0,
      boosts: 0,
      boostTier: 0,
    });
  });
});

describe("normalizeGuildStats", () => {
  it("maps Discord guild payloads into safe numbers", () => {
    expect(normalizeGuildStats(
      { name: "Phoenix RP", approximate_member_count: 120, approximate_presence_count: 34, premium_subscription_count: 7, premium_tier: 2 },
      [{ id: "1" }, { id: "2" }],
    )).toEqual({
      available: true,
      name: "Phoenix RP",
      members: 120,
      online: 34,
      roles: 2,
      boosts: 7,
      boostTier: 2,
    });
  });
});
