import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import { SiteHeader } from "@/components/SiteHeader";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SiteConfigProvider } from "@/components/SiteConfigProvider";
import { DEFAULT_SITE_CONFIG } from "@/lib/site-config";

const siteConfig = {
  ...DEFAULT_SITE_CONFIG,
  discordUrl: "https://discord.gg/phoenix-test",
  connectUrl: "fivem://connect/phoenix-test",
};

vi.mock("@/lib/site", () => ({
  getSiteConfig: async () => ({
    ...DEFAULT_SITE_CONFIG,
    discordUrl: "https://discord.gg/phoenix-test",
    connectUrl: "fivem://connect/phoenix-test",
  }),
  formatSiteText: (text: string, site: { siteName: string; siteShortName: string }) =>
    text.replaceAll("{site}", site.siteName).replaceAll("{short}", site.siteShortName),
}));

vi.mock("@/lib/use-auth", () => ({
  useAuth: () => ({ loading: false, user: null }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

async function renderHome() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  const page = await Home();
  return render(
    <ThemeProvider initialTheme="phoenix">
      <SiteConfigProvider value={siteConfig}>
        <SiteHeader />
        {page}
      </SiteConfigProvider>
    </ThemeProvider>
  );
}

describe("Home page", () => {
  it("renders the main hero and DB-driven summary values", async () => {
    await renderHome();

    expect(screen.getByRole("heading", { name: /tunisian\\s+phoenix\\s+rp.*rise\\s+from the ashes\\./i })).toBeInTheDocument();
    expect(screen.getAllByText(/Born from fire/i).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /join the discord/i })[0]).toHaveAttribute(
      "href",
      siteConfig.discordUrl
    );
    expect(screen.getAllByText(DEFAULT_SITE_CONFIG.connectCode).length).toBeGreaterThan(0);
    expect(screen.getAllByText(DEFAULT_SITE_CONFIG.statPlatformValue).length).toBeGreaterThan(0);
    expect(screen.getAllByText(DEFAULT_SITE_CONFIG.statSlotsValue).length).toBeGreaterThan(0);
    expect(screen.getAllByText(DEFAULT_SITE_CONFIG.statRegionValue).length).toBeGreaterThan(0);
    expect(screen.getAllByText(DEFAULT_SITE_CONFIG.statFrameworkValue).length).toBeGreaterThan(0);
    expect(screen.getByText("Law enforcement")).toBeInTheDocument();
    expect(screen.getByText("Emergency services")).toBeInTheDocument();
    expect(screen.getByText("Civilian life")).toBeInTheDocument();
    expect(screen.getByText("The underground")).toBeInTheDocument();
  });

  it("offers Discord and connect calls to action inside the tour section", async () => {
    await renderHome();

    const tour = screen.getByRole("region", { name: /see the city before you fly in/i });
    expect(within(tour).getByRole("link", { name: /join the discord/i })).toHaveAttribute("href", siteConfig.discordUrl);
    expect(within(tour).getByRole("link", { name: /connect to server/i })).toHaveAttribute("href", siteConfig.connectUrl);
    expect(within(tour).getByText(DEFAULT_SITE_CONFIG.connectCode)).toBeInTheDocument();
  });

  it("opens the theme dropdown with 4 options", async () => {
    await renderHome();

    const trigger = screen.getByRole("button", { name: /theme: phoenix/i });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const group = screen.getByRole("radiogroup", { name: /color theme/i });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Phoenix" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Light" })).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("radio", { name: "Dark" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "System" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(screen.queryByRole("radiogroup", { name: /color theme/i })).not.toBeInTheDocument();
  });

  it("shows desktop login menu with Discord options", async () => {
    await renderHome();

    const login = screen.getByRole("button", { name: /login/i });
    expect(login).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(login);
    expect(login).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: /login with discord/i })).toHaveAttribute("href", DEFAULT_SITE_CONFIG.loginUrl);
    expect(screen.getByRole("menuitem", { name: /join discord/i })).toHaveAttribute("href", siteConfig.discordUrl);
  });
});
