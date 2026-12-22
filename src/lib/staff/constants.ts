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
  "panel.access": "Open the Staff Center",
  "roles.manage": "Manage staff roles",
  "members.manage": "Manage staff members",
  "settings.manage": "Change website settings",
  "notifications.manage": "Manage notifications",
  "applications.manage": "Review applications",
  "updates.manage": "Deploy application updates",
};

export const PERMISSION_DESCRIPTIONS: Record<PermissionKey, string> = {
  "panel.access": "Allows the member to sign in to and view the staff dashboard and activity logs. It does not grant access to administrative tools by itself.",
  "roles.manage": "Allows the member to create, edit, delete, reorder, and configure staff roles and their permissions, including Discord role imports.",
  "members.manage": "Allows the member to view and manage staff membership, including assigning or removing staff roles.",
  "settings.manage": "Allows the member to change website and server-facing configuration available in Staff Center settings.",
  "notifications.manage": "Allows the member to manage staff notifications and notification preferences for the platform.",
  "applications.manage": "Allows the member to review, process, and manage submitted staff or whitelist applications.",
  "updates.manage": "Allows the member to inspect GitHub release status and trigger production application deployments. Reserved for trusted operators.",
};

export const ROLE_ICONS = ["crown", "shield", "star", "bolt", "wrench", "user"] as const;
export type RoleIconName = (typeof ROLE_ICONS)[number];
