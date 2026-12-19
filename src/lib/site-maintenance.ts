import { LOCKED_OWNER_DISCORD_ID, PERMISSIONS } from "@/lib/staff/constants";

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
    discordId === LOCKED_OWNER_DISCORD_ID ||
    permissions.includes(PERMISSIONS.SETTINGS_MANAGE)
  );
}
