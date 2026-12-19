import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";

export default async function StaffRolesPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const can = !!access?.permissions.includes(PERMISSIONS.ROLES_MANAGE);
  if (!session || !can || !isOwner(session.userId)) notFound();
  redirect("/staff/settings");
}
