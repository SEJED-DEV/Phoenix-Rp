import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";

const SETTINGS = [
  {
    href: "/staff/settings/site-customise",
    title: "Site Customise",
    description: "Maintenance copy, taskbar links, quick menu, landing and tour content.",
    badge: "Content",
  },
  {
    href: "/staff/settings/roles",
    title: "Roles & Discord",
    description: "Staff roles, permissions, Discord connection status, and role import.",
    badge: "Access",
  },
] as const;

export default async function StaffSettingsPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const canManage = !!access?.permissions.includes(PERMISSIONS.SETTINGS_MANAGE);
  if (!session || !canManage || !isOwner(session.userId)) notFound();

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="cc-hero">
            <div>
              <p className="eyebrow">
                <Link href="/staff" style={{ color: "inherit", textDecoration: "none" }}>
                  Staff / Control Center
                </Link>
              </p>
              <h1 className="page-title">Owner <span className="text-accent">settings</span></h1>
              <p className="page-lead">Choose a settings area. This page is only available to the locked owner account.</p>
            </div>
          </section>

          <section className="cc-module-grid">
            {SETTINGS.map((item) => (
              <Link key={item.href} href={item.href} className="card cc-module" style={{ textDecoration: "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                  <div>
                    <p className="section-kicker">{item.badge}</p>
                    <h2 className="card-title" style={{ marginTop: 8 }}>{item.title}</h2>
                    <p className="panel-muted" style={{ marginTop: 8 }}>{item.description}</p>
                  </div>
                  <span className="btn btn-ghost btn-small" aria-hidden="true">Open</span>
                </div>
              </Link>
            ))}
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
