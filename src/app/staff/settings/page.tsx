import Link from "next/link";
import { SettingsNavigation } from "@/components/SettingsNavigation";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";

const SETTINGS = [
  { href: "/staff/settings/site-customise", title: "Site appearance & content", description: "Control the public navigation, landing page copy, quick menu, tour content and maintenance messaging.", badge: "Website", meta: "5 editable sections", icon: "✦", accent: "warm" },
  { href: "/staff/settings/roles", title: "Manage Site Roles", description: "Manage Phoenix site roles, permission boundaries, role icons, colours and automatic Discord role synchronisation.", badge: "Access control", meta: "Role management", icon: "⬡", accent: "blue" },
] as const;

export default async function StaffSettingsPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.SETTINGS_MANAGE) || !isOwner(session.userId)) notFound();

  return <main className="staff-page staff-settings-page">
    <div className="container section-stack staff-page-inner">
      <section className="cc-hero settings-hero">
        <div>
          <p className="eyebrow"><Link href="/staff">STAFF CONTROL CENTER</Link> <span aria-hidden="true">/</span> CONFIGURATION</p>
          <h1 className="page-title">Workspace <span className="text-accent">settings</span></h1>
          <p className="page-lead">A central place to shape the Phoenix RP experience and manage who can access its tools.</p>
        </div>
        <span className="cc-pill"><span className="cc-pill-dot"/> Owner access</span>
      </section>
      <SettingsNavigation />
      <section className="settings-intro">
        <div><span className="settings-intro-mark">⚙</span><div><strong>Configuration center</strong><p>Changes are saved to the production configuration store and take effect across the site.</p></div></div>
        <span>OWNER ONLY</span>
      </section>
      <section className="settings-hub-grid" aria-label="Settings categories">
        {SETTINGS.map(item => <Link key={item.href} href={item.href} className={`settings-hub-card settings-card-${item.accent}`}>
          <div className="settings-card-top"><span className="settings-card-icon">{item.icon}</span><span className="settings-card-badge">{item.badge}</span></div>
          <div className="settings-card-copy"><h2>{item.title}</h2><p>{item.description}</p></div>
          <div className="settings-card-foot"><span>{item.meta}</span><span className="settings-card-arrow">↗</span></div>
        </Link>)}
      </section>
    </div>
  </main>;
}
