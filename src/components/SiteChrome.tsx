import type { ReactNode } from "react";
import { getSiteConfig } from "@/lib/site";
import { getSession } from "@/lib/auth";
import { canBypassMaintenance } from "@/lib/site-maintenance";
import { getUserAccess } from "@/lib/staff/access";
import { MaintenanceScreen } from "@/components/MaintenanceScreen";

export async function SiteChrome({ children }: { children: ReactNode }) {
  const site = await getSiteConfig();
  if (!site.maintenanceEnabled) return <>{children}</>;

  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (canBypassMaintenance(session?.userId, access?.permissions ?? [])) return <>{children}</>;

  return <MaintenanceScreen site={site} />;
}
