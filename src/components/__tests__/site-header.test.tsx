import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteConfigProvider } from "@/components/SiteConfigProvider";
import { DEFAULT_SITE_CONFIG } from "@/lib/site-config";

vi.mock("@/lib/use-auth", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/components/ThemeSwitcher", () => ({ ThemeSwitcher: () => <div /> }));
vi.mock("@/components/MobileNav", () => ({ MobileNav: () => <div /> }));
vi.mock("@/components/NotificationBell", () => ({
  NotificationBell: () => <div />,
}));
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} />
  ),
}));

describe("SiteHeader", () => {
  it("renders taskbar links from site settings", () => {
    const site = {
      ...DEFAULT_SITE_CONFIG,
      navLinks: [
        { label: "Server status", href: "/status" },
        { label: "Community", href: "https://example.com", external: true },
      ],
    };

    render(
      <SiteConfigProvider value={site}>
        <SiteHeader />
      </SiteConfigProvider>
    );

    expect(screen.getByRole("link", { name: "Server status" })).toHaveAttribute(
      "href",
      "/status"
    );
    expect(screen.getByRole("link", { name: "Community" })).toHaveAttribute(
      "href",
      "https://example.com"
    );
  });
});
