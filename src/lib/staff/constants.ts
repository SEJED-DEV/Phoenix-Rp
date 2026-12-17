export const LOCKED_OWNER_DISCORD_ID = "985444871722631199";

export const PERMISSIONS = {
  PANEL_ACCESS: "panel.access",
  ROLES_MANAGE: "roles.manage",
  MEMBERS_MANAGE: "members.manage",
  SETTINGS_MANAGE: "settings.manage",
  NOTIFICATIONS_MANAGE: "notifications.manage",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
export const ALL_PERMISSIONS: PermissionKey[] = Object.values(PERMISSIONS);
export const DEFAULT_ROLE_NAMES = ["Owner", "Admin", "User"] as const;
