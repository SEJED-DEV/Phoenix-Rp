"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { MobileNav } from "./MobileNav";
import { useSiteConfig } from "./SiteConfigProvider";
import { useAuth } from "@/lib/use-auth";
import { NotificationBell } from "./NotificationBell";
import { clientLog } from "@/lib/client-log";

export function SiteHeader() {
  const site = useSiteConfig();
  const pathname = usePathname() || "/";
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        accountButtonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="site-header">
      <div className="container">
        <div className="header-pill">
          <Link className="brand" href="/" aria-label={`${site.siteName} - ${site.uiLabels.home}`}>
            <span className="brand-mark" aria-hidden="true">
              <Image src={site.logoUrl} alt="" width={26} height={26} className="brand-mark-img" priority unoptimized />
            </span>
            <span className="brand-name"><span className="brand-name-main">{site.siteShortName}</span></span>
          </Link>

          <nav className="header-nav" aria-label={site.uiLabels.primaryNav}>
            {site.navLinks.filter((item) => typeof item.href === "string" && item.href.trim().length > 0).map((item) => item.external ? (
              <a
                key={`${item.label}-${item.href}`}
                className="nav-link"
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void clientLog("nav.click", { target: item.href, area: "header" })}
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={`${item.label}-${item.href}`}
                className={`nav-link${pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/")) ? " is-active" : ""}`}
                href={item.href}
                onClick={() => void clientLog("nav.click", { target: item.href, area: "header" })}
              >
                {item.label}
              </Link>
            ))}
            {user?.isStaff ? <Link className={`nav-link${pathname === "/staff" || pathname.startsWith("/staff/") ? " is-active" : ""}`} aria-current={pathname === "/staff" || pathname.startsWith("/staff/") ? "page" : undefined} href="/staff" onClick={() => void clientLog("nav.click", { target: "/staff", area: "header" })}>Staff</Link> : null}
          </nav>

          <div className="header-actions">
            <div className="header-desktop-only"><ThemeSwitcher /></div>
            {user ? <div className="header-desktop-only"><NotificationBell enabled={!!user} /></div> : null}

            <div className="login-menu" ref={menuRef}>
              <button
                ref={accountButtonRef}
                type="button"
                className={user ? "user-chip-btn" : "btn btn-primary btn-small header-login-btn"}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls="public-account-menu"
                onClick={() => { const next=!open; void clientLog("header.account.toggle", { open: next, authenticated: !!user }); setOpen(next); }}
              >
                {user ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={user.avatar} alt="" className="user-avatar" width={22} height={22} />
                    <span className="user-name">{user.username}</span>
                  </>
                ) : (
                  <>{site.uiLabels.login}</>
                )}
                <svg className="login-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
              </button>
              {open && (
                <div id="public-account-menu" className="login-dropdown" role="menu" aria-label={user ? "Account options" : "Login options"}>
                  {user ? (
                    <>
                      <Link role="menuitem" className="login-dropdown-item" href="/profile" onClick={() => { void clientLog("nav.click", { target: "profile", area: "header" }); setOpen(false); }}>
                        <UserIcon /><span>Profile</span>
                      </Link>
                      {user.isStaff ? (
                        <Link role="menuitem" className="login-dropdown-item" href="/staff" onClick={() => { void clientLog("nav.click", { target: "staff", area: "header" }); setOpen(false); }}>
                          <ShieldIcon /><span>Staff Panel</span>
                        </Link>
                      ) : null}
                      {user.isOwner ? (
                        <Link role="menuitem" className="login-dropdown-item" href="/staff/settings" onClick={() => { void clientLog("nav.click", { target: "staff_settings", area: "header" }); setOpen(false); }}>
                          <ShieldIcon /><span>Owner Settings</span>
                        </Link>
                      ) : null}
                      <form action="/api/auth/logout" method="post"><button type="submit" role="menuitem" className="login-dropdown-item" onClick={() => { void clientLog("auth.logout.click", { area: "header" }); setOpen(false); }}><LogoutIcon /><span>Logout</span></button></form>
                    </>
                  ) : (
                    <a role="menuitem" className="login-dropdown-item" href={site.loginUrl} onClick={() => { void clientLog("auth.login.click", { area: "header" }); setOpen(false); }}>
                      <DiscordIcon /><span>{site.uiLabels.loginWithDiscord}</span>
                    </a>
                  )}
                  <a role="menuitem" className="login-dropdown-item" href={site.discordUrl} target="_blank" rel="noopener noreferrer" onClick={() => { void clientLog("nav.click", { target: "discord", area: "header" }); setOpen(false); }}>
                    <DiscordIcon /><span>{site.uiLabels.joinDiscord}</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <MobileNav user={user} />
    </header>
  );
}

function DiscordIcon() {
  return (<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" width="16" height="16"><path d="M20.32 4.37A19.8 19.8 0 0 0 15.42 2.85a.07.07 0 0 0-.08.04c-.21.38-.45.87-.61 1.25a18.27 18.27 0 0 0-5.48 0 12.64 12.64 0 0 0-.62-1.25.08.08 0 0 0-.08-.04 19.74 19.74 0 0 0-4.9 1.52.07.07 0 0 0-.03.03C.5 9.05-.36 13.58.06 18.05a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .09-.03c.46-.63.87-1.3 1.22-2.01a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.9.08.08 0 0 1-.01-.13c.13-.1.25-.19.37-.29a.08.08 0 0 1 .08-.01c3.93 1.8 8.18 1.8 12.07 0a.08.08 0 0 1 .08.01c.12.1.25.2.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.88.9a.08.08 0 0 0-.04.11c.36.71.77 1.38 1.22 2.01a.08.08 0 0 0 .09.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.68-3.55-13.66a.06.06 0 0 0-.03-.03zM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42zm7.97 0c-1.18 0-2.15-1.08-2.15-2.42 0-1.33.95-2.42 2.15-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42z" /></svg>);
}
function LogoutIcon() { return (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" width="16" height="16"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></svg>); }
function UserIcon() { return (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" width="16" height="16"><path d="M20 21a8 8 0 0 0-16 0" /><circle cx="12" cy="7" r="4" /></svg>); }
function ShieldIcon() { return (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" width="16" height="16"><path d="M12 3 20 6v6c0 5-3.4 7.4-8 9-4.6-1.6-8-4-8-9V6l8-3Z" /><path d="m9 12 2 2 4-5" /></svg>); }
