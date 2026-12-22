import { describe, expect, it } from "vitest";
import { mapRoleRows } from "../roles";
import { canDeleteRole, canRemoveAdminCapability } from "../role-guards";

describe("mapRoleRows", () => {
  it("merges flat permission rows onto their role", () => {
    const roles = [{
      id: "r1",
      name: "Admin",
      color: "#d0a86a",
      icon: "shield",
      description: "Administrative access",
      locked: false,
      is_system: true,
    }];
    const perms = [
      { role_id: "r1", permission_key: "panel.access" },
      { role_id: "r1", permission_key: "roles.manage" },
    ];

    const mapped = mapRoleRows(roles, perms);

    expect(mapped).toHaveLength(1);
    expect(mapped[0].permissions).toEqual(["panel.access", "roles.manage"]);
    expect(mapped[0].icon).toBe("shield");
  });

  it("preserves sort_order when mapping role rows", () => {
    const mapped = mapRoleRows([{
      id: "r1", name: "Moderator", color: "#5865f2", icon: "shield",
      description: "", locked: false, is_system: false, sort_order: 7,
    }], []);
    expect(mapped[0].sort_order).toBe(7);
  });

  it("uses sensible default icons when icon is missing", () => {
    const mapped = mapRoleRows([
      { id: "o", name: "Owner", color: "#fff", icon: null, description: "", locked: true, is_system: true },
      { id: "u", name: "User", color: "#fff", icon: null, description: "", locked: false, is_system: true },
    ], []);

    expect(mapped[0].icon).toBe("crown");
    expect(mapped[1].icon).toBe("user");
  });
});

describe("canDeleteRole", () => {
  it("keeps Owner and User non-deletable", () => {
    expect(canDeleteRole({ id: "1", name: "Owner", locked: true, is_system: true })).toBe(false);
    expect(canDeleteRole({ id: "2", name: "User", locked: false, is_system: true })).toBe(false);
  });

  it("allows deleting a custom unlocked role", () => {
    expect(canDeleteRole({ id: "3", name: "Moderator", locked: false, is_system: false })).toBe(true);
  });
});

describe("canRemoveAdminCapability", () => {
  const admin = { id: "r1", name: "Admin", locked: false, is_system: true };

  it("allows changing permissions when the role itself keeps admin access", () => {
    expect(canRemoveAdminCapability(admin, {
      r1: ["panel.access", "roles.manage"],
      r2: ["panel.access"],
    })).toBe(true);
  });

  it("allows removing admin access when another role keeps it", () => {
    expect(canRemoveAdminCapability(admin, {
      r1: ["panel.access"],
      r2: ["panel.access", "roles.manage"],
    })).toBe(true);
  });

  it("rejects removing admin access from the last admin role", () => {
    expect(canRemoveAdminCapability(admin, {
      r1: ["panel.access"],
      r2: ["panel.access"],
    })).toBe(false);
  });
});
