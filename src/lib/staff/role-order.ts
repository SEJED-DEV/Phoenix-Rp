import type { StaffRoleRow } from "./roles";

export type RoleOrderResult =
  | { ok: true; orderedIds: string[] }
  | { ok: false; error: "invalid_order" | "unknown_role" | "duplicate_role" | "owner_not_first" };

export function validateRoleOrder(roles: StaffRoleRow[], orderedIds: unknown): RoleOrderResult {
  if (!Array.isArray(orderedIds) || !orderedIds.every((id) => typeof id === "string")) {
    return { ok: false, error: "invalid_order" };
  }
  if (orderedIds.length !== roles.length) return { ok: false, error: "invalid_order" };

  const seen = new Set<string>();
  const known = new Set(roles.map((r) => r.id));
  for (const id of orderedIds) {
    if (seen.has(id)) return { ok: false, error: "duplicate_role" };
    seen.add(id);
    if (!known.has(id)) return { ok: false, error: "unknown_role" };
  }

  const owner = roles.find((r) => r.locked || r.name === "Owner");
  if (owner && orderedIds[0] !== owner.id) return { ok: false, error: "owner_not_first" };

  return { ok: true, orderedIds };
}
