"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/staff/settings", label: "Overview", exact: true },
  { href: "/staff/settings/site-customise", label: "Site customisation" },
  { href: "/staff/settings/roles", label: "Manage Site Roles" },
];

export function SettingsNavigation() {
  const pathname = usePathname();
  return <nav className="settings-subnav" aria-label="Settings navigation">
    {items.map(item => {
      const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
      return <Link key={item.href} href={item.href} className={active ? "is-active" : ""} aria-current={active ? "page" : undefined}>
        <span>{item.label}</span><span aria-hidden="true">↗</span>
      </Link>;
    })}
  </nav>;
}
