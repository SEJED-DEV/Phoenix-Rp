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

const primary = [
  { href: "/staff", label: "Overview", icon: "⌂", exact: true },
  { href: "/staff/logs", label: "Activity", icon: "◷" },
];
const moduleLinks = [
  { href: "/staff/applications", label: "Applications", icon: "▤", permission: "applications" },
  { href: "/staff/updates", label: "Deployment center", icon: "↗", permission: "updates" },
];
const adminLinks = [
  { href: "/staff/settings/roles", label: "Roles & access", icon: "⬡", permission: "roles" },
  { href: "/staff/settings", label: "Configuration", icon: "⚙", permission: "settings" },
];

export function StaffWorkspace({ children, username, avatar, canManageApplications, canManageRoles, canManageSettings, canManageUpdates }: Props) {
  const pathname = usePathname();
  const site = useSiteConfig();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<{ available: boolean; behind: number; ahead: number; localChangesCount: number } | null>(null);

  useEffect(() => {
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
  }, []);

  const isActive = (href: string, exact = false) => exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  const renderLink = (item: { href: string; label: string; icon: string; exact?: boolean }) => (
    <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} title={collapsed ? item.label : undefined} className={`ops-nav-link ${isActive(item.href, item.exact) ? "is-active" : ""}`}>
      <span className="ops-nav-icon" aria-hidden="true">{item.icon}</span>
      <span className="ops-nav-label">{item.label}</span>
      {isActive(item.href, item.exact) ? <span className="ops-nav-current" /> : null}
    </Link>
  );

  const availableModules = moduleLinks.filter((item) => item.permission === "applications" ? canManageApplications : canManageUpdates);
  const availableAdmin = adminLinks.filter((item) => item.permission === "roles" ? canManageRoles : canManageSettings);

  return (
    <div className={`phoenix-ops ${collapsed ? "is-collapsed" : ""}`}>
      <button className={`ops-mobile-scrim ${mobileOpen ? "is-visible" : ""}`} aria-label="Close navigation" onClick={() => setMobileOpen(false)} />
      <aside className={`ops-sidebar ${mobileOpen ? "is-open" : ""}`}>
        <Link href="/staff" className="ops-brand" onClick={() => setMobileOpen(false)}>
          <span className="ops-brand-mark"><Image src={site.logoUrl} alt="" width={27} height={27} unoptimized /></span>
          <span className="ops-brand-copy"><strong>{site.siteShortName.toUpperCase()}</strong><small>OPERATIONS</small></span>
        </Link>
        <div className="ops-sidebar-scroll">
          <div className="ops-nav-group">
            <span className="ops-group-label">Workspace</span>
            <nav aria-label="Workspace">{primary.map(renderLink)}</nav>
          </div>
          {availableModules.length > 0 ? <div className="ops-nav-group">
            <span className="ops-group-label">Management</span>
            <nav aria-label="Management">{availableModules.map(renderLink)}</nav>
          </div> : null}
          {availableAdmin.length > 0 ? <div className="ops-nav-group">
            <span className="ops-group-label">Administration</span>
            <nav aria-label="Administration">{availableAdmin.map(renderLink)}</nav>
          </div> : null}
        </div>
        <div className="ops-sidebar-bottom">
          <div className="ops-health"><span className="ops-health-dot" /><span className="ops-health-copy"><strong>All systems operational</strong><small>Phoenix RP services</small></span></div>
          <Link href="/" className="ops-exit-link"><span aria-hidden="true">↗</span><span className="ops-nav-label">Return to website</span></Link>
        </div>
      </aside>

      <div className="ops-main">
        <header className="ops-topbar">
          <div className="ops-topbar-start">
            <button className="ops-mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation">☰</button>
            <button className="ops-collapse" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>☷</button>
            <div className="ops-breadcrumb"><span>{site.siteShortName.toUpperCase()}</span><i>/</i><strong>STAFF OPERATIONS</strong></div>
          </div>
          <div className="ops-topbar-end">
            <span className="ops-environment"><span /> LIVE ENVIRONMENT</span>
            <NotificationBell enabled />
            <div className="ops-profile">
              {avatar ? <Image src={avatar} alt="" width={34} height={34} unoptimized /> : <span className="ops-avatar-fallback">{username.slice(0, 1).toUpperCase()}</span>}
              <span className="ops-profile-copy"><strong>{username}</strong><small>Staff account</small></span>
            </div>
          </div>
        </header>
        {updateStatus?.available && (updateStatus.behind > 0 || updateStatus.ahead > 0 || updateStatus.localChangesCount > 0) ? (
          <section className="ops-update-banner" aria-live="polite">
            <span className="ops-update-symbol">↻</span>
            <div><strong>Deployment attention required</strong><p>{updateStatus.behind > 0 ? `${updateStatus.behind} update(s) available on GitHub. ` : ""}{updateStatus.localChangesCount + updateStatus.ahead > 0 ? `${updateStatus.localChangesCount + updateStatus.ahead} unpublished server change(s) detected.` : ""}</p></div>
            {canManageUpdates ? <Link href="/staff/updates">Review updates <span>→</span></Link> : null}
          </section>
        ) : null}
        <div className="ops-content">{children}</div>
        <footer className="ops-footer"><span>{site.siteShortName.toUpperCase()} OPERATIONS</span><span>SECURE STAFF WORKSPACE</span></footer>
      </div>
    </div>
  );
}
