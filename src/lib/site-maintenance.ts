import { getLockedOwnerDiscordId, PERMISSIONS } from "@/lib/staff/constants";

export function resolveMaintenanceEnabled(
  dbValue: unknown,
  envValue: string | undefined = process.env.SITE_MAINTENANCE
) {
  if (envValue === "1") return true;
  if (envValue === "0") return false;
  return typeof dbValue === "boolean" ? dbValue : false;
}

export function canBypassMaintenance(
  discordId: string | undefined | null,
  permissions: string[]
) {
  if (!discordId) return false;
  return (
    discordId === getLockedOwnerDiscordId() ||
    permissions.includes(PERMISSIONS.SETTINGS_MANAGE)
  );
}
