import { isProtectedRoleName } from "./constants";

export type RoleGuardRole = {
  id: string;
  name: string;
  locked: boolean;
  is_system: boolean;
};

const ADMIN_PERMISSIONS = ["panel.access", "roles.manage"] as const;

function hasAdminPermissions(permissions: string[]) {
  return ADMIN_PERMISSIONS.every((permission) => permissions.includes(permission));
}

export function canDeleteRole(role: RoleGuardRole) {
  return !role.locked && !isProtectedRoleName(role.name);
}

/**
 * Returns false when applying `permissionsByRole` would leave no editable
 * role with both panel.access and roles.manage. The locked Owner role is
 * intentionally excluded by callers so this guard stays meaningful.
 */
export function canRemoveAdminCapability(
  role: RoleGuardRole,
  permissionsByRole: Record<string, string[]>,
) {
  if (hasAdminPermissions(permissionsByRole[role.id] ?? [])) return true;
  return Object.entries(permissionsByRole).some(
    ([roleId, permissions]) => roleId !== role.id && hasAdminPermissions(permissions),
  );
}
