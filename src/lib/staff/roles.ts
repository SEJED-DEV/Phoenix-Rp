import type { createAdminClient } from "@/lib/supabase/admin";
import { ALL_PERMISSIONS } from "@/lib/staff/constants";

type DbClient = NonNullable<ReturnType<typeof createAdminClient>>;

export type StaffRoleRow = {
  id: string;
  name: string;
  color: string;
  icon: string | null;
  description: string;
  locked: boolean;
  is_system: boolean;
  is_active?: boolean;
  discord_role_id?: string | null;
  sort_order: number;
  permissions: string[];
};

type RoleDbRow = {
  id: string;
  name: string;
  color: string | null;
  icon: string | null;
  description: string | null;
  locked: boolean | null;
  is_system: boolean | null;
  is_active?: boolean | null;
  discord_role_id?: string | null;
  sort_order?: number | null;
};

type PermissionDbRow = {
  role_id: string;
  permission_key: string;
};

function defaultIcon(name: string) {
  if (name === "Owner") return "crown";
  if (name === "Admin") return "shield";
  return "user";
}

export function mapRoleRows(roles: RoleDbRow[], permissions: PermissionDbRow[]): StaffRoleRow[] {
  const permissionsByRole = new Map<string, string[]>();
  for (const row of permissions) {
    const list = permissionsByRole.get(row.role_id) ?? [];
    list.push(row.permission_key);
    permissionsByRole.set(row.role_id, list);
  }

  return roles.map((role) => ({
    id: role.id,
    name: role.name,
    color: role.color || "#8aa0b8",
    icon: role.icon || defaultIcon(role.name),
    description: role.description || "",
    locked: !!role.locked,
    is_system: !!role.is_system,
    is_active: role.is_active !== false,
    discord_role_id: role.discord_role_id ?? null,
    sort_order: role.sort_order ?? 0,
    permissions: role.locked || role.name === "Owner" ? [...ALL_PERMISSIONS] : permissionsByRole.get(role.id) ?? [],
  }));
}

export function withDefaultRoles(roles: StaffRoleRow[]): StaffRoleRow[] {
  if (roles.length) return roles;
  return [
    {
      id: "owner-default",
      name: "Owner",
      color: "#d86a4a",
      icon: "crown",
      description: "Locked owner",
      locked: true,
      is_system: true,
      is_active: true,
      sort_order: 0,
      permissions: [...ALL_PERMISSIONS],
    },
    {
      id: "admin-default",
      name: "Admin",
      color: "#8aa0b8",
      icon: "shield",
      description: "",
      locked: false,
      is_system: true,
      is_active: true,
      sort_order: 1,
      permissions: ["panel.access"],
    },
    {
      id: "user-default",
      name: "User",
      color: "#8aa0b8",
      icon: "user",
      description: "",
      locked: false,
      is_system: true,
      is_active: true,
      sort_order: 2,
      permissions: [],
    },
  ];
}

export async function listStaffRoles(db: DbClient): Promise<StaffRoleRow[]> {
  const rolesRes = await db
    .from("staff_roles")
    .select("id,name,color,icon,description,locked,is_system,is_active,discord_role_id,sort_order")
    .order("sort_order")
    .order("name");
  if (rolesRes.error) return [];

  const permsRes = await db.from("staff_role_permissions").select("role_id,permission_key");
  const permissions = (permsRes.data ?? []) as unknown as PermissionDbRow[];
  return mapRoleRows((rolesRes.data ?? []) as unknown as RoleDbRow[], permissions);
}

export async function listEditableAdminPermissionsByRole(db: DbClient) {
  const roles = await listStaffRoles(db);
  const result: Record<string, string[]> = {};
  for (const role of roles) {
    if (role.locked || role.name === "Owner") continue;
    result[role.id] = role.is_active ? role.permissions : [];
  }
  return result;
}
