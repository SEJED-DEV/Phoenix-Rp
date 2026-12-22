import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { MembersManager } from "@/components/MembersManager";

export const metadata = { title: "Manage Members" };

export default async function StaffMembersPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const permissions = access?.permissions ?? [];
  const canView = permissions.includes(PERMISSIONS.MEMBERS_VIEW)
    || permissions.includes(PERMISSIONS.MEMBERS_MANAGE)
    || permissions.includes(PERMISSIONS.MEMBERS_ROLES_ASSIGN)
    || permissions.includes(PERMISSIONS.MEMBERS_ROLES_REMOVE);
  if (!session || !permissions.includes(PERMISSIONS.PANEL_ACCESS) || !canView) notFound();

  return (
    <main className="staff-page">
      <div className="container section-stack staff-page-inner">
        <MembersManager />
      </div>
    </main>
  );
}
