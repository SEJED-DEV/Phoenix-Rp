import { describe, expect, it } from "vitest";
import { mapDiscordRoles } from "@/lib/discord-roles";

describe("Discord role import mapping", () => {
  it("skips @everyone and managed bot roles", () => {
    const roles = mapDiscordRoles([
      { id: "1", name: "@everyone", color: 0, managed: false, position: 0 },
      { id: "2", name: "MEE6", color: 0, managed: true, position: 9 },
      { id: "3", name: "Admin", color: 0xd86a4a, managed: false, position: 8 },
    ]);

    expect(roles).toEqual([
      { id: "3", name: "Admin", color: "#d86a4a", position: 8 },
    ]);
  });

  it("uses a safe color for roles without one", () => {
    const roles = mapDiscordRoles([
      { id: "4", name: "Moderator", color: 0, managed: false, position: 4 },
    ]);

    expect(roles).toEqual([
      { id: "4", name: "Moderator", color: "#5865f2", position: 4 },
    ]);
  });
});
