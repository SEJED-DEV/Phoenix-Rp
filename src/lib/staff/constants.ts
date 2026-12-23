export function getLockedOwnerDiscordId(): string {
  const value = process.env.PHOENIX_OWNER_DISCORD_ID?.trim() || "";
  return /^\\d{15,22}$/.test(value) ? value : "";
}

export const PERMISSIONS = {
  PANEL_ACCESS: "panel.access",
  ROLES_MANAGE: "roles.manage",
  MEMBERS_MANAGE: "members.manage",
  MEMBERS_VIEW: "members.view",
  MEMBERS_ROLES_ASSIGN: "members.roles.assign",
  MEMBERS_ROLES_REMOVE: "members.roles.remove",
  MEMBERS_STAFF_MANAGE: "members.staff.manage",
  MEMBERS_SELF_MANAGE: "members.self.manage",
  SETTINGS_MANAGE: "settings.manage",
  NOTIFICATIONS_MANAGE: "notifications.manage",
  APPLICATIONS_MANAGE: "applications.manage",
  APPLICATIONS_VIEW: "applications.view",
  APPLICATIONS_REVIEW: "applications.review",
  APPLICATIONS_QUESTIONS: "applications.questions",
  APPLICATIONS_ELIGIBILITY: "applications.eligibility",
  APPLICATIONS_FORMS: "applications.forms",
  UPDATES_MANAGE: "updates.manage",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
export const ALL_PERMISSIONS: PermissionKey[] = Object.values(PERMISSIONS);
export const DEFAULT_ROLE_NAMES = ["Owner", "Admin", "User"] as const;

export function isProtectedRoleName(name: string) {
  const normalized = name.trim().toLowerCase();
  return normalized === "owner" || normalized === "user";
}

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  "panel.access": "Open the Staff Center",
  "roles.manage": "Manage staff roles",
  "members.manage": "Legacy full member management",
  "members.view": "View the member directory",
  "members.roles.assign": "Assign roles to members",
  "members.roles.remove": "Remove roles from members",
  "members.staff.manage": "Manage other staff members",
  "members.self.manage": "Manage your own roles",
  "settings.manage": "Change website settings",
  "notifications.manage": "Manage notifications",
  "applications.manage": "Full application management (legacy)",
  "applications.view": "View submitted applications",
  "applications.review": "Approve or deny submissions and score answers",
  "applications.questions": "Create and edit application questions and form text",
  "applications.eligibility": "Configure allowed, blocked, and required Discord roles",
  "applications.forms": "Create forms and open or close applications",
  "updates.manage": "Deploy application updates",
};

export const PERMISSION_DESCRIPTIONS: Record<PermissionKey, string> = {
  "panel.access": "Allows the member to sign in to and view the staff dashboard and activity logs. It does not grant access to administrative tools by itself.",
  "roles.manage": "Allows the member to create, edit, delete, reorder, and configure staff roles and their permissions, including Discord role imports.",
  "members.manage": "Legacy compatibility permission. Grants member viewing and role assignment/removal for non-staff members. It does not permit editing staff accounts or the holder's own roles.",
  "members.view": "Allows the member to open the member directory and inspect member profiles, assigned Phoenix roles, and recent sign-in information.",
  "members.roles.assign": "Allows the member to assign eligible, active Phoenix roles to non-staff members. Assigning roles to staff also requires Manage other staff members.",
  "members.roles.remove": "Allows the member to remove eligible Phoenix roles from non-staff members. Removing roles from staff also requires Manage other staff members.",
  "members.staff.manage": "Additional safeguard for changing roles on another staff account. This permission never bypasses the protected Owner account or role hierarchy checks.",
  "members.self.manage": "Explicit high-risk permission allowing the holder to assign or remove their own roles. Without it, self-role changes are always blocked.",
  "settings.manage": "Allows the member to change website and server-facing configuration available in Staff Center settings.",
  "notifications.manage": "Allows the member to manage staff notifications and notification preferences for the platform.",
  "applications.manage": "Legacy full-access permission. Grants every application permission below.",
  "applications.view": "Allows the member to view application forms and submitted answers without changing them.",
  "applications.review": "Allows the member to score, approve, deny, and add review notes to submissions.",
  "applications.questions": "Allows the member to create, edit, reorder, and remove application questions and form copy.",
  "applications.eligibility": "Allows the member to configure allowed, blocked, and required Discord role rules.",
  "applications.forms": "Allows the member to create application forms and open or close them.",
  "updates.manage": "Allows the member to inspect GitHub release status and trigger production application deployments. Reserved for trusted operators.",
};

export const ROLE_ICONS = ["crown", "shield", "star", "bolt", "wrench", "user", "users", "sword", "heart", "flame", "gem", "trophy", "briefcase", "code", "headset", "camera", "compass", "flag", "badge", "leaf", "sparkles", "building", "rocket", "eye"] as const;
export type RoleIconName = (typeof ROLE_ICONS)[number];
