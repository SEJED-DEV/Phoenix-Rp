"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NotificationBell } from "@/components/NotificationBell";
import { useSiteConfig } from "@/components/SiteConfigProvider";

type Props = {
  children: React.ReactNode;
  username: string;
  avatar: string;
  canManageApplications: boolean;
  canManageRoles: boolean;
  canManageSettings: boolean;
  canManageUpdates: boolean;
};

const groups: { label: string; items: { href: string; label: string; icon: string; exact?: boolean; permission?: string }[] }[] = [
  { label: "Workspace", items: [{ href: "/staff", label: "Overview", icon: "grid", exact: true }, { href: "/staff/logs", label: "Activity logs", icon: "activity" }] },
  { label: "Management", items: [{ href: "/staff/applications", label: "Applications", icon: "inbox", permission: "applications" }, { href: "/staff/updates", label: "Deployment center", icon: "rocket", permission: "updates" }] },
  { label: "Administration", items: [{ href: "/staff/settings/roles", label: "Roles & access", icon: "shield", permission: "roles" }, { href: "/staff/settings", label: "Site settings", icon: "sliders", permission: "settings" }] },
];

function WorkspaceIcon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    activity: <path d="M3 12h4l3-8 4 16 3-8h4"/>,
    inbox: <><path d="M4 4h16v13h-5l-3 3-3-3H4z"/><path d="M8 10h8M8 13h5"/></>,
    rocket: <><path d="M5 14c-2 1-3 4-3 6 2 0 5-1 6-3M9 15l-1-5c3-5 8-7 13-7 0 5-2 10-7 13l-5-1Z"/><circle cx="15" cy="9" r="2"/></>,
    shield: <><path d="M12 3 20 6v6c0 5-3.4 7.4-8 9-4.6-1.6-8-4-8-9V6z"/><path d="m9 12 2 2 4-5"/></>,
    sliders: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></>,
    external: <><path d="M14 3h7v7M21 3l-9 9"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
    panel: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name] || paths.grid}</svg>;
}

export function StaffWorkspace({ children, username, avatar, canManageApplications, canManageRoles, canManageSettings, canManageUpdates }: Props) {
  const pathname = usePathname();
  const site = useSiteConfig();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<{ available: boolean; behind: number; ahead: number; localChangesCount: number } | null>(null);

  useEffect(() => {
    if (!canManageUpdates) return;
    let active = true;
    const check = async () => {
      try {
        const response = await fetch("/api/staff/updates", { cache: "no-store" });
        if (!response.ok) return;
        const payload = await response.json();
        if (active && payload.status) setUpdateStatus(payload.status);
      } catch { /* updater status is non-critical */ }
    };
    void check();
    const timer = window.setInterval(() => void check(), 120000);
    return () => { active = false; window.clearInterval(timer); };
  }, [canManageUpdates]);

  useEffect(() => { setMobileOpen(false); }, [pathname]);
  const isActive = (href: string, exact?: boolean) => exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  const visible = (permission?: string) => !permission || (permission === "applications" && canManageApplications) || (permission === "roles" && canManageRoles) || (permission === "settings" && canManageSettings) || (permission === "updates" && canManageUpdates);
  const title = groups.flatMap(group => group.items).find(item => isActive(item.href, item.exact))?.label || "Staff workspace";

  return <div className={`phoenix-ops ${collapsed ? "is-collapsed" : ""}`}>
    <button className={`ops-mobile-scrim ${mobileOpen ? "is-visible" : ""}`} aria-label="Close navigation" onClick={() => setMobileOpen(false)}/>
    <aside className={`ops-sidebar ${mobileOpen ? "is-open" : ""}`}>
      <Link href="/staff" className="ops-brand">
        <span className="ops-brand-mark"><Image src={site.logoUrl} alt="" width={30} height={30} unoptimized/></span>
        <span className="ops-brand-copy"><strong>{site.siteShortName}</strong><small>STAFF CONTROL CENTER</small></span>
      </Link>
      <div className="ops-sidebar-scroll">
        {groups.map(group => {
          const items = group.items.filter(item => visible(item.permission));
          if (!items.length) return null;
          return <div className="ops-nav-group" key={group.label}>
            <span className="ops-group-label">{group.label}</span>
            <nav aria-label={group.label}>
              {items.map(item => <Link key={item.href} href={item.href} title={collapsed ? item.label : undefined} className={`ops-nav-link ${isActive(item.href, item.exact) ? "is-active" : ""}`}>
                <span className="ops-nav-icon"><WorkspaceIcon name={item.icon}/></span>
                <span className="ops-nav-label">{item.label}</span>
                {isActive(item.href, item.exact) ? <span className="ops-nav-current"/> : null}
              </Link>)}
            </nav>
          </div>;
        })}
      </div>
      <div className="ops-sidebar-bottom">
        <div className="ops-health"><span className="ops-health-dot"/><span className="ops-health-copy"><strong>Workspace online</strong><small>Protected staff environment</small></span></div>
        <Link href="/" className="ops-exit-link"><span className="ops-nav-icon"><WorkspaceIcon name="external"/></span><span className="ops-nav-label">Return to website</span></Link>
      </div>
    </aside>
    <div className="ops-main">
      <header className="ops-topbar">
        <div className="ops-topbar-start">
          <button className="ops-mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><WorkspaceIcon name="menu"/></button>
          <button className="ops-collapse" onClick={() => setCollapsed(value => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}><WorkspaceIcon name="panel"/></button>
          <div className="ops-breadcrumb"><span>{site.siteShortName}</span><i>/</i><strong>{title}</strong></div>
        </div>
        <div className="ops-topbar-end">
          {canManageUpdates ? <span className="ops-environment"><span/> LIVE ENVIRONMENT</span> : null}
          <NotificationBell enabled/>
          <div className="ops-profile">
            {avatar ? <Image src={avatar} alt="" width={38} height={38} unoptimized/> : <span className="ops-avatar-fallback">{username.slice(0,1).toUpperCase()}</span>}
            <span className="ops-profile-copy"><strong>{username}</strong><small>Staff account</small></span>
          </div>
        </div>
      </header>
      {updateStatus?.available && (updateStatus.behind > 0 || updateStatus.ahead > 0 || updateStatus.localChangesCount > 0) ? <section className="ops-update-banner" aria-live="polite">
        <span className="ops-update-symbol">↻</span>
        <div><strong>Deployment attention required</strong><p>{updateStatus.behind > 0 ? `${updateStatus.behind} update(s) available on GitHub. ` : ""}{updateStatus.localChangesCount + updateStatus.ahead > 0 ? `${updateStatus.localChangesCount + updateStatus.ahead} unpublished server change(s) detected.` : ""}</p></div>
        <Link href="/staff/updates">Review release <span>→</span></Link>
      </section> : null}
      <div className="ops-content">{children}</div>
      <footer className="ops-footer"><span>{site.siteShortName.toUpperCase()} · STAFF CONTROL CENTER</span><span>ACCESS IS LOGGED · USE RESPONSIBLY</span></footer>
    </div>
  </div>;
}
