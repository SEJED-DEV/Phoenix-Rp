import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { StaffUpdateCenter } from "@/components/StaffUpdateCenter";

export const instant = false;

export default async function StaffUpdatesPage() {
  const session=await getSession();
  const access=session?await getUserAccess(session.userId):null;
  if(!session||!isOwner(session.userId)||!access?.permissions.includes(PERMISSIONS.UPDATES_MANAGE))notFound();
  return <StaffUpdateCenter />;
}
