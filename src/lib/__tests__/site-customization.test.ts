import { describe, expect, it } from "vitest";
import { normalizeSiteCustomization, type SiteCustomizationValues } from "@/lib/site-customization";
import { DEFAULT_SITE_CONFIG } from "@/lib/site-config";

const fallback: SiteCustomizationValues = {
  maintenanceEnabled: DEFAULT_SITE_CONFIG.maintenanceEnabled,
  maintenanceTitle: DEFAULT_SITE_CONFIG.maintenanceTitle,
  maintenanceMessage: DEFAULT_SITE_CONFIG.maintenanceMessage,
  maintenanceEta: DEFAULT_SITE_CONFIG.maintenanceEta,
  navLinks: DEFAULT_SITE_CONFIG.navLinks,
  contextMenuItems: DEFAULT_SITE_CONFIG.contextMenuItems,
  heroLineOne: DEFAULT_SITE_CONFIG.heroLineOne,
  heroLineTwo: DEFAULT_SITE_CONFIG.heroLineTwo,
  heroLead: DEFAULT_SITE_CONFIG.heroLead,
  aboutKicker: DEFAULT_SITE_CONFIG.aboutKicker,
  aboutTitle: DEFAULT_SITE_CONFIG.aboutTitle,
  aboutLead: DEFAULT_SITE_CONFIG.aboutLead,
  aboutText: DEFAULT_SITE_CONFIG.aboutText,
  cityKicker: DEFAULT_SITE_CONFIG.cityKicker,
  cityTitle: DEFAULT_SITE_CONFIG.cityTitle,
  citySubtitle: DEFAULT_SITE_CONFIG.citySubtitle,
  paths: DEFAULT_SITE_CONFIG.paths,
  stepsKicker: DEFAULT_SITE_CONFIG.stepsKicker,
  stepsTitle: DEFAULT_SITE_CONFIG.stepsTitle,
  stepsSubtitle: DEFAULT_SITE_CONFIG.stepsSubtitle,
  steps: DEFAULT_SITE_CONFIG.steps,
  joinKicker: DEFAULT_SITE_CONFIG.joinKicker,
  joinTitle: DEFAULT_SITE_CONFIG.joinTitle,
  joinText: DEFAULT_SITE_CONFIG.joinText,
  ctaDiscordLabel: DEFAULT_SITE_CONFIG.ctaDiscordLabel,
  ctaConnectLabel: DEFAULT_SITE_CONFIG.ctaConnectLabel,
  directConnectLabel: DEFAULT_SITE_CONFIG.directConnectLabel,
  factStatusLabel: DEFAULT_SITE_CONFIG.factStatusLabel,
  factHostLabel: DEFAULT_SITE_CONFIG.factHostLabel,
  tourKicker: DEFAULT_SITE_CONFIG.tourKicker,
  tourTitle: DEFAULT_SITE_CONFIG.tourTitle,
  tourSubtitle: DEFAULT_SITE_CONFIG.tourSubtitle,
  tourItems: DEFAULT_SITE_CONFIG.tourItems,
};

describe("site customization normalization", () => {
  it("drops navigation links with unsafe hrefs", () => {
    const result = normalizeSiteCustomization(
      {
        navLinks: [
          { label: "Docs", href: "/docs" },
          { label: "Bad", href: "javascript:alert(1)" },
        ],
      },
      fallback
    );

    expect(result.navLinks).toEqual([
      { label: "Docs", href: "/docs", external: false },
    ]);
  });

  it("caps the taskbar at eight usable links", () => {
    const navLinks = Array.from({ length: 9 }, (_, index) => ({
      label: `Link ${index + 1}`,
      href: `/page-${index + 1}`,
    }));
    const result = normalizeSiteCustomization({ navLinks }, fallback);

    expect(result.navLinks).toHaveLength(8);
    expect(result.navLinks[7]).toEqual({
      label: "Link 8",
      href: "/page-8",
      external: false,
    });
  });

  it("normalizes context actions and requires a destination or action", () => {
    const result = normalizeSiteCustomization(
      {
        contextMenu: [
          { id: "status", label: "Server status", href: "/status" },
          { label: "Copy", action: "copy_connect" },
          { label: "Dangerous", href: "javascript:alert(1)" },
          { label: "Nothing" },
        ],
      },
      fallback
    );

    expect(result.contextMenuItems).toEqual([
      { id: "status", label: "Server status", href: "/status", external: false },
      {
        id: "copy",
        label: "Copy",
        action: "copy_connect",
        external: false,
      },
    ]);
  });

  it("trims maintenance copy and keeps the DB flag", () => {
    const result = normalizeSiteCustomization(
      {
        maintenanceEnabled: true,
        maintenanceTitle: "  Back soon  ",
        maintenanceMessage: "  Update in progress.  ",
        maintenanceEta: "  today  ",
      },
      fallback
    );

    expect(result.maintenanceEnabled).toBe(true);
    expect(result.maintenanceTitle).toBe("Back soon");
    expect(result.maintenanceMessage).toBe("Update in progress.");
    expect(result.maintenanceEta).toBe("today");
  });

  it("normalizes landing and tour copy from the owner form", () => {
    const result = normalizeSiteCustomization(
      {
        heroLineOne: "  Rise again  ",
        aboutTitle: "  Built by you  ",
        tourKicker: "  Take a look  ",
        tourTitle: "  City first  ",
        tourSubtitle: "  A fast preview.  ",
        tourItems: [
          { title: " Streets ", description: " Atmosphere " },
          { title: "", description: "ignored" },
          { title: "People", description: "Community" },
        ],
      },
      fallback
    );

    expect(result.heroLineOne).toBe("Rise again");
    expect(result.aboutTitle).toBe("Built by you");
    expect(result.tourKicker).toBe("Take a look");
    expect(result.tourTitle).toBe("City first");
    expect(result.tourSubtitle).toBe("A fast preview.");
    expect(result.tourItems).toEqual([
      { title: "Streets", description: "Atmosphere" },
      { title: "People", description: "Community" },
    ]);
  });

  it("falls back when an owner clears a content list", () => {
    const result = normalizeSiteCustomization(
      { paths: [], steps: [], tourItems: [] },
      fallback
    );

    expect(result.paths).toEqual(DEFAULT_SITE_CONFIG.paths);
    expect(result.steps).toEqual(DEFAULT_SITE_CONFIG.steps);
    expect(result.tourItems).toEqual(DEFAULT_SITE_CONFIG.tourItems);
  });
});
