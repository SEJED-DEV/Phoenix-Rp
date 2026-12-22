import { describe, expect, it } from "vitest";
import { withDefaultRoles } from "@/lib/staff/roles";

describe("staff role defaults", () => {
  it("shows Owner, Admin and User when the database returns no roles", () => {
    const roles = withDefaultRoles([]);

    expect(roles.map((role) => role.name)).toEqual(["Owner", "Admin", "User"]);
    expect(roles.map((role) => role.sort_order)).toEqual([0, 1, 2]);
    expect(roles[0]).toMatchObject({
      icon: "crown",
      locked: true,
      permissions: ["panel.access", "roles.manage", "members.manage", "settings.manage", "notifications.manage", "applications.manage"],
    });
    expect(roles[1]).toMatchObject({ icon: "shield", permissions: ["panel.access"] });
    expect(roles[2]).toMatchObject({ icon: "user", permissions: [] });
  });

  it("keeps real database roles when they exist", () => {
    const custom = {
      id: "custom",
      name: "Moderator",
      color: "#5865f2",
      icon: "shield",
      description: "",
      locked: false,
      is_system: false,
      sort_order: 4,
      permissions: ["panel.access"],
    };

    expect(withDefaultRoles([custom])).toEqual([custom]);
  });
});
