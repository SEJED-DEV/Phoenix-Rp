import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { SiteCustomiseManager } from "@/components/SiteCustomiseManager";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getSiteConfig } from "@/lib/site";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";

export default async function StaffSiteCustomisePage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const canManage = !!access?.permissions.includes(PERMISSIONS.SETTINGS_MANAGE);
  if (!session || !canManage || !isOwner(session.userId)) notFound();

  const site = await getSiteConfig();

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="cc-hero">
            <div>
              <p className="eyebrow">
                <Link href="/staff/settings" style={{ color: "inherit", textDecoration: "none" }}>
                  Staff / Settings
                </Link>
              </p>
              <h1 className="page-title">Site <span className="text-accent">Customise</span></h1>
              <p className="page-lead">Edit maintenance copy, taskbar, quick menu, and landing/tour content. Changes save to the database.</p>
            </div>
          </section>
          <SiteCustomiseManager site={site} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
