import { describe, expect, it } from "vitest";
import { canSeeOwnerSettings, isOwner } from "../access";
import { LOCKED_OWNER_DISCORD_ID } from "../constants";

describe("owner settings access", () => {
  it("allows only the locked owner with role management permission", () => {
    expect(isOwner(LOCKED_OWNER_DISCORD_ID)).toBe(true);
    expect(canSeeOwnerSettings(LOCKED_OWNER_DISCORD_ID, ["panel.access", "roles.manage"])).toBe(true);
    expect(canSeeOwnerSettings("123", ["panel.access", "roles.manage"])).toBe(false);
    expect(canSeeOwnerSettings(LOCKED_OWNER_DISCORD_ID, ["panel.access"])).toBe(false);
  });
});
