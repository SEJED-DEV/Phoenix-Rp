"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NotificationBell } from "@/components/NotificationBell";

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
  { href: "/staff", label: "Overview", icon: "◫", exact: true },
  { href: "/staff/logs", label: "Activity logs", icon: "⌁" },
];

export function StaffWorkspace({ children, username, avatar, canManageApplications, canManageRoles, canManageSettings, canManageUpdates }: Props) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<{ available: boolean; behind: number; ahead: number; localChangesCount: number } | null>(null);
  useEffect(() => {
    let active = true;
    const check = async () => { try { const response = await fetch("/api/staff/updates", { cache: "no-store" }); if (!response.ok) return; const payload = await response.json(); if (active && payload.status) setUpdateStatus(payload.status); } catch { /* updater checks are non-critical */ } };
    void check(); const timer = window.setInterval(() => void check(), 120000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  const active = (href: string, exact = false) => exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  const navLink = (item: { href: string; label: string; icon: string; exact?: boolean }) => (
    <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`staff-nav-link ${active(item.href, item.exact) ? "is-active" : ""}`}>
      <span className="staff-nav-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span>
      {active(item.href, item.exact) ? <span className="staff-nav-indicator" /> : null}
    </Link>
  );

  return (
    <div className="staff-workspace">
      <button className="staff-mobile-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} hidden={!mobileOpen} />
      <aside className={`staff-sidebar ${mobileOpen ? "is-open" : ""}`}>
        <Link href="/staff" className="staff-brand" onClick={() => setMobileOpen(false)}>
          <span className="staff-brand-mark"><span>✦</span></span>
          <span><strong>PHOENIX</strong><small>STAFF OPERATIONS</small></span>
        </Link>
        <div className="staff-sidebar-label">WORKSPACE</div>
        <nav className="staff-nav" aria-label="Staff navigation">
          {primary.map(navLink)}
          {canManageUpdates ? navLink({ href: "/staff/updates", label: "Application updates", icon: "↻" }) : null}
          {canManageApplications ? <>{navLink({ href: "/staff/applications", label: "Applications", icon: "▤" })}</> : null}
        </nav>
        {canManageRoles || canManageSettings ? <>
          <div className="staff-sidebar-label staff-sidebar-label-spaced">ADMINISTRATION</div>
          <nav className="staff-nav" aria-label="Administration">
            {canManageRoles ? navLink({ href: "/staff/settings/roles", label: "Roles & Discord", icon: "⬡" }) : null}
            {canManageSettings ? navLink({ href: "/staff/settings", label: "Settings", icon: "⚙" }) : null}
          </nav>
        </> : null}
        <div className="staff-sidebar-bottom">
          <div className="staff-system-status"><span className="staff-live-dot" /><span><strong>System online</strong><small>Phoenix RP operations</small></span></div>
          <Link href="/" className="staff-back-link">↗ <span>Back to website</span></Link>
        </div>
      </aside>
      <div className="staff-main">
        <header className="staff-topbar">
          <div className="staff-topbar-left">
            <button className="staff-menu-toggle" aria-label="Open navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)}>☰</button>
            <div><span className="staff-topbar-eyebrow">PHOENIX RP / OPERATIONS</span><strong>Staff Center</strong></div>
          </div>
          <div className="staff-topbar-right">
            <NotificationBell enabled />
            <div className="staff-user">
              {avatar ? <Image src={avatar} alt="" width={34} height={34} unoptimized /> : <span className="staff-user-fallback">{username.slice(0,1).toUpperCase()}</span>}
              <span><strong>{username}</strong><small>Staff member</small></span>
            </div>
          </div>
        </header>
        {updateStatus?.available && (updateStatus.behind > 0 || updateStatus.ahead > 0 || updateStatus.localChangesCount > 0) ? (
          <section className="staff-update-notice" aria-live="polite">
            <span className="staff-update-notice-icon">↻</span>
            <div className="staff-update-notice-copy"><strong>Application update attention required</strong><span>{updateStatus.behind > 0 ? `${updateStatus.behind} commit(s) available on GitHub main. ` : ""}{updateStatus.localChangesCount + updateStatus.ahead > 0 ? `${updateStatus.localChangesCount + updateStatus.ahead} unpublished local change(s) detected on the server.` : ""}</span></div>
            {canManageUpdates ? <Link href="/staff/updates" className="staff-update-notice-button">Check this out →</Link> : <span className="staff-update-owner-hint">Please notify an owner</span>}
          </section>
        ) : null}
        <div className="staff-content">{children}</div>
      </div>
    </div>
  );
}
