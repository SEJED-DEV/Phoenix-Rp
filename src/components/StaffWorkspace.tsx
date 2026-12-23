"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NotificationBell } from "@/components/NotificationBell";
import { useSiteConfig } from "@/components/SiteConfigProvider";

type Props = {
  children: React.ReactNode;
  username: string;
  avatar: string;
  canManageApplications: boolean;
  canManageMembers: boolean;
  canManageRoles: boolean;
  canManageSettings: boolean;
  canManageUpdates: boolean;
  canViewUpdateLogs: boolean;
  canViewErrors: boolean;
};

const groups: { label: string; hint: string; items: { href: string; label: string; icon: string; exact?: boolean; permission?: string }[] }[] = [
  { label: "Workspace", hint: "YOUR DESK", items: [
    { href: "/staff", label: "Overview", icon: "grid", exact: true },
    { href: "/staff/logs", label: "Logs", icon: "activity" },
    { href: "/staff/errors", label: "Errors & incidents", icon: "bug", permission: "errors" },
    { href: "/staff/rate-limits", label: "Rate Limit Center", icon: "activity", permission: "errors" },
  ] },
  { label: "Management", hint: "COMMUNITY", items: [
    { href: "/staff/applications", label: "Applications", icon: "inbox", permission: "applications" },
    { href: "/staff/members", label: "Manage members", icon: "users", permission: "members" },
    { href: "/staff/updates/logs", label: "Deployment logs", icon: "activity", permission: "updateLogs" },
    { href: "/staff/updates", label: "Deployment center", icon: "rocket", permission: "updates" },
  ] },
  { label: "Administration", hint: "CONFIGURATION", items: [
    { href: "/staff/settings/roles", label: "Roles & access", icon: "shield", permission: "roles" },
    { href: "/staff/settings", label: "Site settings", icon: "sliders", permission: "settings" },
  ] },
];

function WorkspaceIcon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    bug: <><path d="M8 8 6 5M16 8l2-3M4 13H2M22 13h-2M7 18l-2 3M17 18l2 3"/><rect x="6" y="7" width="12" height="14" rx="5"/><path d="M9 12h.01M15 12h.01M10 16h4M12 3v4"/></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    activity: <path d="M3 12h4l3-8 4 16 3-8h4"/>,
    inbox: <><path d="M4 4h16v13h-5l-3 3-3-3H4z"/><path d="M8 10h8M8 13h5"/></>,
    rocket: <><path d="M5 14c-2 1-3 4-3 6 2 0 5-1 6-3M9 15l-1-5c3-5 8-7 13-7 0 5-2 10-7 13l-5-1Z"/><circle cx="15" cy="9" r="2"/></>,
    shield: <><path d="M12 3 20 6v6c0 5-3.4 7.4-8 9-4.6-1.6-8-4-8-9V6z"/><path d="m9 12 2 2 4-5"/></>,
    sliders: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></>,
    external: <><path d="M14 3h7v7M21 3l-9 9"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
    panel: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name] || paths.grid}</svg>;
}

export function StaffWorkspace({ children, username, avatar, canManageApplications, canManageMembers, canManageRoles, canManageSettings, canManageUpdates, canViewUpdateLogs, canViewErrors }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const site = useSiteConfig();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<{ available: boolean; behind: number; ahead: number; localChangesCount: number } | null>(null);
  const [sidebarCounts, setSidebarCounts] = useState<{ applicationsPending: number; applicationsOnHold: number; deploymentFailed: boolean; openErrors: number }>({ applicationsPending: 0, applicationsOnHold: 0, deploymentFailed: false, openErrors: 0 });
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileProfileMenuRef = useRef<HTMLDivElement>(null);
  const mobileProfileButtonRef = useRef<HTMLButtonElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!canManageUpdates) return;
    let active = true;
    const check = async () => {
      try {
        const response = await fetch("/api/staff/updates", { cache: "no-store" });
        if (!response.ok) return;
        const payload = await response.json();
        if (active && payload.status) setUpdateStatus(payload.status);
      } catch { /* update discovery is non-critical */ }
    };
    void check();
    const timer = window.setInterval(() => void check(), 120000);
    return () => { active = false; window.clearInterval(timer); };
  }, [canManageUpdates]);

  useEffect(() => {
    let active = true;
    const checkCounts = async () => {
      try {
        const response = await fetch("/api/staff/sidebar-counts", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (active) setSidebarCounts({
          applicationsPending: Number(data.applicationsPending) || 0,
          applicationsOnHold: Number(data.applicationsOnHold) || 0,
          deploymentFailed: data.deploymentFailed === true,
          openErrors: Number(data.openErrors) || 0,
        });
      } catch { /* sidebar counts are non-critical */ }
    };
    void checkCounts();
    const timer = window.setInterval(() => void checkCounts(), 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  // Refresh the active staff route without a full browser reload. This keeps server-rendered
  // counts, submissions, member data, audit events, and settings state current.
  useEffect(() => {
    let active = true;
    const refreshVisibleWorkspace = () => {
      if (active && document.visibilityState === "visible") router.refresh();
    };
    const timer = window.setInterval(refreshVisibleWorkspace, 20000);
    window.addEventListener("focus", refreshVisibleWorkspace);
    document.addEventListener("visibilitychange", refreshVisibleWorkspace);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshVisibleWorkspace);
      document.removeEventListener("visibilitychange", refreshVisibleWorkspace);
    };
  }, [router]);

  useEffect(() => { setMobileOpen(false); setProfileMenuOpen(false); }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        mobileMenuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!profileMenuRef.current?.contains(target) && !mobileProfileMenuRef.current?.contains(target)) setProfileMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const mobileHasFocus = !!mobileProfileMenuRef.current?.contains(document.activeElement);
      setProfileMenuOpen(false);
      if (mobileHasFocus) mobileProfileButtonRef.current?.focus();
      else profileMenuButtonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("pointerdown", onPointerDown); document.removeEventListener("keydown", onKeyDown); };
  }, [profileMenuOpen]);
  const isActive = (href: string, exact?: boolean) => exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  const visible = (permission?: string) => !permission
    || (permission === "applications" && canManageApplications)
    || (permission === "members" && canManageMembers)
    || (permission === "roles" && canManageRoles)
    || (permission === "settings" && canManageSettings)
    || (permission === "updates" && canManageUpdates)
    || (permission === "updateLogs" && canViewUpdateLogs && sidebarCounts.deploymentFailed)
    || (permission === "errors" && canViewErrors);
  const activeItem = groups.flatMap((group) => group.items).find((item) => isActive(item.href, item.exact));
  const title = activeItem?.label || "Staff workspace";

  return (
    <div className={`phoenix-ops phoenix-command ${collapsed ? "is-collapsed" : ""}`}>
      <button className={`ops-mobile-scrim pc-scrim ${mobileOpen ? "is-visible" : ""}`} aria-label="Close navigation" aria-hidden={!mobileOpen} tabIndex={mobileOpen ? 0 : -1} onClick={() => setMobileOpen(false)} />
      <aside id="staff-workspace-navigation" className={`ops-sidebar pc-sidebar ${mobileOpen ? "is-open" : ""}`} aria-label="Staff workspace navigation">
        <Link href="/staff" className="ops-brand pc-brand">
          <span className="ops-brand-mark pc-brand-mark"><Image src={site.logoUrl} alt="" width={34} height={34} unoptimized /></span>
          <span className="ops-brand-copy pc-brand-copy"><strong>{site.siteShortName}</strong><small>OPERATIONS SUITE</small></span>
          <span className="pc-brand-spark">✳</span>
        </Link>

        <div className="pc-sidebar-caption"><span>COMMAND MENU</span><span>v2.0</span></div>
        <div className="ops-sidebar-scroll pc-nav-scroll">
          {groups.map((group, index) => {
            const items = group.items.filter((item) => visible(item.permission));
            if (!items.length) return null;
            return (
              <div className="ops-nav-group pc-nav-group" key={group.label}>
                <span className="ops-group-label pc-group-label"><span>{group.hint}</span><b>0{index + 1}</b></span>
                <nav aria-label={group.label}>
                  {items.map((item) => (
                    <Link key={item.href} href={item.href} title={collapsed ? item.label : undefined} aria-current={isActive(item.href, item.exact) ? "page" : undefined} className={`ops-nav-link pc-nav-link ${isActive(item.href, item.exact) ? "is-active" : ""}`}>
                      <span className="ops-nav-icon pc-nav-icon"><WorkspaceIcon name={item.icon} /></span>
                      <span className="ops-nav-label">{item.label}</span>
                      {item.href === "/staff/applications" && sidebarCounts.applicationsPending + sidebarCounts.applicationsOnHold > 0 ? <span className="pc-nav-count" aria-label={`${sidebarCounts.applicationsPending} pending, ${sidebarCounts.applicationsOnHold} on hold`}>{sidebarCounts.applicationsPending + sidebarCounts.applicationsOnHold > 99 ? "99+" : sidebarCounts.applicationsPending + sidebarCounts.applicationsOnHold}</span> : null}
                      {item.href === "/staff/updates/logs" && sidebarCounts.deploymentFailed ? <span className="pc-nav-alert" aria-label="Deployment failed">!</span> : null}
                      {item.href === "/staff/errors" && sidebarCounts.openErrors > 0 ? <span className="pc-nav-count" aria-label={`${sidebarCounts.openErrors} unresolved incidents`}>{sidebarCounts.openErrors > 99 ? "99+" : sidebarCounts.openErrors}</span> : null}
                      <span className="pc-nav-arrow">↗</span>
                    </Link>
                  ))}
                </nav>
              </div>
            );
          })}
        </div>

        <div className="ops-sidebar-bottom pc-sidebar-bottom">
          <div className="pc-support-card"><span className="pc-support-icon">✦</span><div><strong>Need a hand?</strong><small>Sejed.dev Support</small></div><a href="https://sejed.dev/support" target="_blank" rel="noreferrer" aria-label="Open support">↗</a></div>
          <div className="ops-health pc-health"><span className="ops-health-dot" /><span className="ops-health-copy"><strong>All systems operational</strong><small>Staff environment protected</small></span></div>
          <Link href="/" className="ops-exit-link pc-exit"><span className="ops-nav-icon"><WorkspaceIcon name="external" /></span><span className="ops-nav-label">Back to website</span></Link>
        </div>
      </aside>

      <div className="ops-main pc-main">
        <header className="ops-topbar pc-topbar">
          <div className="ops-topbar-start pc-topbar-start">
            <button ref={mobileMenuButtonRef} className="ops-mobile-menu pc-mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation" aria-expanded={mobileOpen} aria-controls="staff-workspace-navigation"><WorkspaceIcon name="menu" /></button>
            <button className="ops-collapse pc-collapse" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}><WorkspaceIcon name="panel" /></button>
            <div className="pc-crumb"><span>PHOENIX</span><i>/</i><strong>{title}</strong></div>
          </div>
          <div className="ops-topbar-end pc-topbar-end">
            <span className="pc-secure-label"><i /> SECURE SESSION</span>
            {canManageUpdates ? <Link href="/staff/updates" className="pc-release-link"><span>↻</span> Update center</Link> : null}
            <NotificationBell enabled />
            <div className="pc-user-menu" ref={profileMenuRef}>
              <button
                ref={profileMenuButtonRef}
                type="button"
                className={"ops-profile pc-user pc-user-trigger " + (profileMenuOpen ? "is-open" : "")}
                aria-label={"Account options for " + username}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                aria-controls="staff-account-menu-desktop"
                onClick={() => setProfileMenuOpen((open) => !open)}
              >
                {avatar ? <Image src={avatar} alt="" width={38} height={38} unoptimized /> : <span className="ops-avatar-fallback">{username.slice(0, 1).toUpperCase()}</span>}
                <span className="ops-profile-copy pc-user-copy"><strong>{username}</strong><small>{canManageUpdates ? "Owner account" : "Staff account"}</small></span>
                <span className="pc-user-caret" aria-hidden="true">⌄</span>
              </button>
              {profileMenuOpen ? (
                <div id="staff-account-menu-desktop" className="pc-profile-dropdown pc-profile-dropdown-desktop" role="menu" aria-label="Staff account menu">
                  <Link href="/profile" role="menuitem" onClick={() => setProfileMenuOpen(false)}>My profile <span>↗</span></Link>
                  <Link href="/staff" role="menuitem" onClick={() => setProfileMenuOpen(false)}>Staff console <span>↗</span></Link>
                  <form action="/api/auth/logout" method="post"><button type="submit" role="menuitem" onClick={() => setProfileMenuOpen(false)}>Log out <span>↗</span></button></form>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        {updateStatus?.available && (updateStatus.behind > 0 || updateStatus.ahead > 0 || updateStatus.localChangesCount > 0) ? (
          <section className="ops-update-banner pc-update-banner" aria-live="polite">
            <span className="ops-update-symbol">↻</span>
            <div><strong>A release is waiting for attention</strong><p>{updateStatus.behind > 0 ? `${updateStatus.behind} new update(s) are ready for review. ` : ""}{updateStatus.localChangesCount + updateStatus.ahead > 0 ? "Unpublished server changes also need review." : "Production will remain unchanged until you approve it."}</p></div>
            <Link href="/staff/updates">Review update <span>→</span></Link>
          </section>
        ) : null}

        <div className="ops-content pc-content" key={pathname}>{children}</div>
        <footer className="ops-footer pc-footer"><span>{site.siteShortName.toUpperCase()} / OPERATIONS</span><span>SECURE STAFF ENVIRONMENT · ACTIVITY IS LOGGED</span></footer>

        <nav className="pc-mobile-bottom" aria-label="Staff quick navigation">
          <Link href="/staff" aria-current={isActive("/staff", true) ? "page" : undefined} className={isActive("/staff", true) ? "is-active" : ""}><WorkspaceIcon name="grid" /><span>Home</span></Link>
          {canManageApplications ? <Link href="/staff/applications" aria-current={isActive("/staff/applications") ? "page" : undefined} className={isActive("/staff/applications") ? "is-active" : ""}><WorkspaceIcon name="inbox" /><span>Applications</span></Link> : null}
          {canManageMembers ? <Link href="/staff/members" aria-current={isActive("/staff/members") ? "page" : undefined} className={isActive("/staff/members") ? "is-active" : ""}><WorkspaceIcon name="users" /><span>Members</span></Link> : null}
          {canManageUpdates ? <Link href="/staff/updates" aria-current={isActive("/staff/updates") ? "page" : undefined} className={isActive("/staff/updates") ? "is-active" : ""}><WorkspaceIcon name="rocket" /><span>Updates</span></Link> : null}
          {canViewErrors ? <Link href="/staff/errors" aria-current={isActive("/staff/errors") ? "page" : undefined} className={isActive("/staff/errors") ? "is-active" : ""}><WorkspaceIcon name="bug" /><span>Errors</span></Link> : null}
          <div className="pc-mobile-profile" ref={mobileProfileMenuRef}>
            <button ref={mobileProfileButtonRef} type="button" aria-haspopup="menu" aria-expanded={profileMenuOpen} aria-controls="staff-account-menu-mobile" className={profileMenuOpen ? "is-active" : ""} onClick={() => setProfileMenuOpen((open) => !open)}>
              {avatar ? <Image src={avatar} alt="" width={24} height={24} unoptimized /> : <span className="ops-avatar-fallback">{username.slice(0, 1).toUpperCase()}</span>}
              <span>Account</span>
            </button>
            {profileMenuOpen ? <div id="staff-account-menu-mobile" className="pc-profile-dropdown pc-profile-dropdown-mobile" role="menu" aria-label="Account menu">
              <Link href="/profile" role="menuitem" onClick={() => setProfileMenuOpen(false)}>My profile</Link>
              <Link href="/staff" role="menuitem" onClick={() => setProfileMenuOpen(false)}>Staff console</Link>
              <form action="/api/auth/logout" method="post"><button type="submit" role="menuitem">Log out <span>↗</span></button></form>
            </div> : null}
          </div>
        </nav>
      </div>
    </div>
  );
}
