import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ChangelogPage from "@/app/changelog/page";
import { SiteConfigProvider } from "@/components/SiteConfigProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { DEFAULT_SITE_CONFIG } from "@/lib/site-config";

vi.mock("@/lib/site", () => ({
  getSiteConfig: async () => DEFAULT_SITE_CONFIG,
  formatSiteText: (text: string, site: { siteName: string; siteShortName: string }) =>
    text.replaceAll("{site}", site.siteName).replaceAll("{short}", site.siteShortName),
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

describe("Changelog page", () => {
  it("renders the changelog heading and key entries", async () => {
    const page = await ChangelogPage();
    render(
      <ThemeProvider initialTheme="phoenix">
        <SiteConfigProvider value={DEFAULT_SITE_CONFIG}>
          {page}
        </SiteConfigProvider>
      </ThemeProvider>
    );

    expect(screen.getByRole("heading", { name: /changelog/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Website update/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/desert/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Docs/i).length).toBeGreaterThan(0);
  });
});
