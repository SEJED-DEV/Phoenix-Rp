export const LOCKED_OWNER_DISCORD_ID = "985444871722631199";

export const PERMISSIONS = {
  PANEL_ACCESS: "panel.access",
  ROLES_MANAGE: "roles.manage",
  MEMBERS_MANAGE: "members.manage",
  SETTINGS_MANAGE: "settings.manage",
  NOTIFICATIONS_MANAGE: "notifications.manage",
  APPLICATIONS_MANAGE: "applications.manage",
  UPDATES_MANAGE: "updates.manage",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
export const ALL_PERMISSIONS: PermissionKey[] = Object.values(PERMISSIONS);
export const DEFAULT_ROLE_NAMES = ["Owner", "Admin", "User"] as const;

export function isProtectedRoleName(name: string) {
  return name === 'Owner' || name === 'User';
}

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  "panel.access": "Access staff panel",
  "roles.manage": "Manage roles",
  "members.manage": "Manage members",
  "settings.manage": "Manage settings",
  "notifications.manage": "Manage notifications",
  "applications.manage": "Manage applications",
  "updates.manage": "Manage application updates",
};

export const ROLE_ICONS = ["crown", "shield", "star", "bolt", "wrench", "user"] as const;
export type RoleIconName = (typeof ROLE_ICONS)[number];
