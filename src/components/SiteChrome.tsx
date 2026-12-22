import { Suspense, type ReactNode } from "react";
import { getSiteConfig } from "@/lib/site";
import { getSession } from "@/lib/auth";
import { canBypassMaintenance } from "@/lib/site-maintenance";
import { getUserAccess } from "@/lib/staff/access";
import { MaintenanceScreen } from "@/components/MaintenanceScreen";
import { PublicSiteFrame } from "@/components/PublicSiteFrame";

export async function SiteChrome({ children }: { children: ReactNode }) {
  const site = await getSiteConfig();

  if (!site.maintenanceEnabled) {
    return <Suspense fallback={<>{children}</>}><PublicSiteFrame>{children}</PublicSiteFrame></Suspense>;
  }

  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;

  if (canBypassMaintenance(session?.userId, access?.permissions ?? [])) {
    return <PublicSiteFrame>{children}</PublicSiteFrame>;
  }

  return <MaintenanceScreen site={site} />;
}
