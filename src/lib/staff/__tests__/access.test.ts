import { describe, expect, it } from "vitest";
import { canSeeOwnerSettings, isOwner } from "../access";

describe("owner settings access", () => {
  it("allows only the server-configured owner with role management permission", () => {
    const previous = process.env.PHOENIX_OWNER_DISCORD_ID;
    process.env.PHOENIX_OWNER_DISCORD_ID = "123456789012345678";
    try {
      expect(isOwner("123456789012345678")).toBe(true);
      expect(canSeeOwnerSettings("123456789012345678", ["panel.access", "roles.manage"])).toBe(true);
      expect(canSeeOwnerSettings("123", ["panel.access", "roles.manage"])).toBe(false);
      expect(canSeeOwnerSettings("123456789012345678", ["panel.access"])).toBe(false);
    } finally {
      if (previous === undefined) delete process.env.PHOENIX_OWNER_DISCORD_ID;
      else process.env.PHOENIX_OWNER_DISCORD_ID = previous;
    }
  });

  it("grants no implicit owner access when the setting is missing", () => {
    const previous = process.env.PHOENIX_OWNER_DISCORD_ID;
    delete process.env.PHOENIX_OWNER_DISCORD_ID;
    try {
      expect(isOwner("some-discord-user-id")).toBe(false);
    } finally {
      if (previous !== undefined) process.env.PHOENIX_OWNER_DISCORD_ID = previous;
    }
  });
});
