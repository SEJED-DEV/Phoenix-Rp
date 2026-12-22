"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSiteConfig } from "./SiteConfigProvider";
import { ThemeSwitcher } from "./ThemeSwitcher";
import type { AuthUser } from "@/lib/use-auth";
import { clientLog } from "@/lib/client-log";
import { NotificationBell } from "./NotificationBell";

export function MobileNav({ user }: { user: AuthUser | null }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const site = useSiteConfig();

  const close = () => { if (ref.current) ref.current.open = false; };

  useEffect(() => {
    if (!accountOpen) return;
    const onDown = (e: PointerEvent) => { if (!accountRef.current?.contains(e.target as Node)) setAccountOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [accountOpen]);

  return (
    <div className="mobile-bottom-bar" aria-label={site.uiLabels.mobileNav}>
      {user ? (
        <div className="mobile-account-wrap" ref={accountRef}>
          <button
            type="button"
            className="mobile-bottom-login mobile-bottom-account"
            aria-label={`${user.username} account`}
            aria-haspopup="menu"
            aria-expanded={accountOpen}
            onClick={() => { const next = !accountOpen; void clientLog("mobile.account.toggle", { open: next }); setAccountOpen(next); }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={user.avatar} alt="" className="mobile-account-avatar" width={26} height={26} />
            <span className="mobile-account-name">{user.username}</span>
          </button>
          {accountOpen && (
            <div className="mobile-account-menu" role="menu" aria-label="Account">
              <Link role="menuitem" className="mobile-account-menu-item" href="/profile" onClick={() => { void clientLog("nav.click", { target: "profile", area: "mobile_account" }); setAccountOpen(false); }}>Profile</Link>
              {user.isStaff ? (
                <Link role="menuitem" className="mobile-account-menu-item" href="/staff" onClick={() => { void clientLog("nav.click", { target: "staff", area: "mobile_account" }); setAccountOpen(false); }}>Staff Panel</Link>
              ) : null}
              {user.isOwner ? (
                <Link role="menuitem" className="mobile-account-menu-item" href="/staff/settings" onClick={() => { void clientLog("nav.click", { target: "staff_settings", area: "mobile_account" }); setAccountOpen(false); }}>Owner Settings</Link>
              ) : null}
              <form action="/api/auth/logout" method="post"><button type="submit" role="menuitem" className="mobile-account-menu-item" onClick={() => { void clientLog("auth.logout.click", { area: "mobile_account" }); setAccountOpen(false); }}>Logout</button></form>
            </div>
          )}
        </div>
      ) : (
        <a className="mobile-bottom-login" href={site.loginUrl} aria-label={site.uiLabels.loginWithDiscord} onClick={() => void clientLog("auth.login.click", { area: "mobile_bottom" })}>
          <DiscordIcon />
          <span>{site.uiLabels.loginWithDiscord}</span>
        </a>
      )}

      {user ? <NotificationBell enabled={!!user} tone="mobile" /> : null}

      <details className="nav-mobile" ref={ref}>
        <summary aria-label={site.uiLabels.openMenu} onClick={() => void clientLog("mobile.menu.toggle", { area: "mobile_bottom" })}>
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </summary>
        <div className="nav-mobile-panel" onClick={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest(".theme-menu")) return;
          close();
        }}>
          {site.navLinks.map((item) => item.external ? (
            <a key={`${item.label}-${item.href}`} href={item.href} target="_blank" rel="noopener noreferrer" onClick={() => { void clientLog("nav.click", { target: item.href, area: "mobile_menu" }); close(); }}>{item.label}</a>
          ) : (
            <Link key={`${item.label}-${item.href}`} href={item.href} onClick={() => { void clientLog("nav.click", { target: item.href, area: "mobile_menu" }); close(); }}>{item.label}</Link>
          ))}
          <div className="mobile-menu-theme">
            <span className="mobile-menu-theme-label">{site.uiLabels.theme}</span>
            <ThemeSwitcher />
          </div>
        </div>
      </details>
    </div>
  );
}

function DiscordIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" width="18" height="18">
      <path d="M20.32 4.37A19.8 19.8 0 0 0 15.42 2.85a.07.07 0 0 0-.08.04c-.21.38-.45.87-.61 1.25a18.27 18.27 0 0 0-5.48 0 12.64 12.64 0 0 0-.62-1.25.08.08 0 0 0-.08-.04 19.74 19.74 0 0 0-4.9 1.52.07.07 0 0 0-.03.03C.5 9.05-.36 13.58.06 18.05a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .09-.03c.46-.63.87-1.3 1.22-2.01a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.9.08.08 0 0 1-.01-.13c.13-.1.25-.19.37-.29a.08.08 0 0 1 .08-.01c3.93 1.8 8.18 1.8 12.07 0a.08.08 0 0 1 .08.01c.12.1.25.2.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.88.9a.08.08 0 0 0-.04.11c.36.71.77 1.38 1.22 2.01a.08.08 0 0 0 .09.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.68-3.55-13.66a.06.06 0 0 0-.03-.03zM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42zm7.97 0c-1.18 0-2.15-1.08-2.15-2.42 0-1.33.95-2.42 2.15-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42z" />
    </svg>
  );
}
