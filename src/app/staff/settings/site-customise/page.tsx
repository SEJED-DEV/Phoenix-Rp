import Link from "next/link";
import { SettingsNavigation } from "@/components/SettingsNavigation";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { SiteCustomiseManager } from "@/components/SiteCustomiseManager";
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
      <main className="staff-page">
        <div className="container section-stack staff-page-inner">
          <SettingsNavigation />
          <section className="cc-hero">
            <div>
              <p className="eyebrow">
                <Link href="/staff/settings" style={{ color: "inherit", textDecoration: "none" }}>
                  Staff Control Center / Settings
                </Link>
              </p>
              <h1 className="page-title">Site <span className="text-accent">Customise</span></h1>
              <p className="page-lead">Manage the live public-facing experience. Each section saves independently and refreshes the site configuration after a successful save.</p>
            </div>
          </section>
          <SiteCustomiseManager site={site} />
        </div>
      </main>
    );
}
