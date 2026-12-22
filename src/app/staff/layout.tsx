import "./staff.css";
import { StaffWorkspace } from "@/components/StaffWorkspace";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { ALL_PERMISSIONS, PERMISSIONS } from "@/lib/staff/constants";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  return (
    <StaffWorkspace
      username={session?.username || "Staff"}
      avatar={session?.avatar || ""}
      canManageApplications={!!access?.permissions.some((permission) => [PERMISSIONS.APPLICATIONS_MANAGE, PERMISSIONS.APPLICATIONS_VIEW, PERMISSIONS.APPLICATIONS_REVIEW, PERMISSIONS.APPLICATIONS_QUESTIONS, PERMISSIONS.APPLICATIONS_ELIGIBILITY, PERMISSIONS.APPLICATIONS_FORMS].includes(permission as typeof PERMISSIONS.APPLICATIONS_MANAGE))}
      canManageMembers={!!access?.permissions.some((permission) => [PERMISSIONS.MEMBERS_MANAGE, PERMISSIONS.MEMBERS_VIEW, PERMISSIONS.MEMBERS_ROLES_ASSIGN, PERMISSIONS.MEMBERS_ROLES_REMOVE].includes(permission as typeof PERMISSIONS.MEMBERS_MANAGE))}
      canManageRoles={!!access?.permissions.includes(PERMISSIONS.ROLES_MANAGE)}
      canManageSettings={!!access?.permissions.includes(PERMISSIONS.SETTINGS_MANAGE)}
      canManageUpdates={isOwner(session?.userId) && !!access?.permissions.includes(PERMISSIONS.UPDATES_MANAGE)}
      canViewUpdateLogs={!!access?.permissions.includes(PERMISSIONS.UPDATES_MANAGE)}
      canViewErrors={!!session && ALL_PERMISSIONS.every((permission) => access?.permissions.includes(permission))}
    >
      {children}
    </StaffWorkspace>
  );
}
