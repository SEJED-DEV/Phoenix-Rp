"use client";

import Link from "next/link";
import { useRef } from "react";
import { useSiteConfig } from "./SiteConfigProvider";
import { ThemeSwitcher } from "./ThemeSwitcher";
import type { AuthUser } from "@/lib/use-auth";

/**
 * Mobile bottom bar: primary Discord login/account CTA + menu.
 * Theme selector lives inside the menu (replacing its header spot).
 */
export function MobileNav({ user }: { user: AuthUser | null }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const site = useSiteConfig();

  const close = () => {
    if (ref.current) ref.current.open = false;
  };

  return (
    <div className="mobile-bottom-bar" aria-label={site.uiLabels.mobileNav}>
      {user ? (
        <button
          type="button"
          className="mobile-bottom-login mobile-bottom-account"
          aria-label={`${user.username} account`}
          onClick={() => {
            if (ref.current) ref.current.open = !ref.current.open;
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={user.avatar} alt="" className="mobile-account-avatar" width={26} height={26} />
          <span className="mobile-account-name">{user.username}</span>
        </button>
      ) : (
        <a
          className="mobile-bottom-login"
          href={site.loginUrl}
          aria-label={site.uiLabels.loginWithDiscord}
        >
          <DiscordIcon />
          <span>{site.uiLabels.loginWithDiscord}</span>
        </a>
      )}

      <details className="nav-mobile" ref={ref}>
        <summary aria-label={site.uiLabels.openMenu}>
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </summary>
        <div className="nav-mobile-panel" onClick={(e) => {
          // Don't close when interacting with the theme menu inside the panel.
          const target = e.target as HTMLElement;
          if (target.closest(".theme-menu")) return;
          close();
        }}>
          <Link href="/#about" onClick={close}>{site.uiLabels.about}</Link>
          <Link href="/#city" onClick={close}>{site.uiLabels.city}</Link>
          <Link href="/#join" onClick={close}>{site.uiLabels.join}</Link>
          <Link href="/docs" onClick={close}>{site.uiLabels.docs}</Link>
          <Link href="/changelog" onClick={close}>{site.uiLabels.changelog}</Link>
          {user ? (
            <a href="/api/auth/logout" onClick={close}>
              Logout
            </a>
          ) : null}
          <a
            href={site.discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={close}
          >
            {site.uiLabels.joinDiscord}
          </a>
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
