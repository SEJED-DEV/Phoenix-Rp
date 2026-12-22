import { describe, expect, it } from "vitest";
import { validateRoleOrder } from "../role-order";

const owner = { id: "owner", name: "Owner", color: "#d86a4a", icon: "crown", description: "", locked: true, is_system: true, sort_order: 0, permissions: ["panel.access","roles.manage"] };
const admin = { id: "admin", name: "Admin", color: "#8aa0b8", icon: "shield", description: "", locked: false, is_system: true, sort_order: 1, permissions: ["panel.access","roles.manage"] };
const user  = { id: "user",  name: "User",  color: "#8aa0b8", icon: "user",   description: "", locked: false, is_system: true, sort_order: 2, permissions: [] };

describe("validateRoleOrder", () => {
  it("accepts a full permutation that keeps Owner first", () => {
    expect(validateRoleOrder([owner, admin, user], ["owner", "user", "admin"])).toEqual({
      ok: true,
      orderedIds: ["owner", "user", "admin"],
    });
  });

  it.each([
    [["owner", "admin"], "invalid_order"],
    [["admin", "owner", "user"], "owner_not_first"],
    [["owner", "admin", "admin"], "duplicate_role"],
    [["owner", "admin", "missing"], "unknown_role"],
  ] as const)("rejects %j with %s", (ids, error) => {
    expect(validateRoleOrder([owner, admin, user], ids as unknown)).toEqual({ ok: false, error });
  });
});
