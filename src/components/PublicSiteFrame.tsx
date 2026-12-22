"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

/**
 * Shared public chrome for every public route.
 * The staff workspace owns its own navigation and must not inherit the public header/footer.
 */
export function PublicSiteFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isStaffRoute = pathname === "/staff" || pathname.startsWith("/staff/");

  if (isStaffRoute) return <>{children}</>;

  return (
    <>
      <SiteHeader />
      {children}
      <SiteFooter />
    </>
  );
}
