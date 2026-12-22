import { describe, expect, it } from "vitest";
import {
  SITE_CUSTOMIZATION_SECTIONS,
  SECTION_DB_COLUMNS,
  SECTION_VALUE_KEYS,
  normalizeSiteCustomization,
  normalizeSiteCustomizationSection,
  type SiteCustomizationValues,
} from "@/lib/site-customization";
import { DEFAULT_SITE_CONFIG } from "@/lib/site-config";

const fallback: SiteCustomizationValues = {
  maintenanceEnabled: DEFAULT_SITE_CONFIG.maintenanceEnabled,
  maintenanceTitle: DEFAULT_SITE_CONFIG.maintenanceTitle,
  maintenanceMessage: DEFAULT_SITE_CONFIG.maintenanceMessage,
  maintenanceEta: DEFAULT_SITE_CONFIG.maintenanceEta,
  siteUrl: DEFAULT_SITE_CONFIG.siteUrl,
  discordUrl: DEFAULT_SITE_CONFIG.discordUrl,
  connectUrl: DEFAULT_SITE_CONFIG.connectUrl,
  loginUrl: DEFAULT_SITE_CONFIG.loginUrl,
  botInviteUrl: DEFAULT_SITE_CONFIG.botInviteUrl,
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
  it("maps each section to only its own value keys and DB columns", () => {
    expect(SITE_CUSTOMIZATION_SECTIONS).toEqual([
      "maintenance",
      "links",
      "nav",
      "context",
      "landing",
      "tour",
    ]);
    expect(SECTION_VALUE_KEYS.maintenance).toEqual([
      "maintenanceTitle",
      "maintenanceMessage",
      "maintenanceEta",
    ]);
    expect(SECTION_DB_COLUMNS.maintenance).toEqual({
      maintenanceTitle: "maintenance_title",
      maintenanceMessage: "maintenance_message",
      maintenanceEta: "maintenance_eta",
    });
    expect(SECTION_VALUE_KEYS.links).toEqual(["siteUrl", "discordUrl", "connectUrl", "loginUrl", "botInviteUrl"]);
    expect(SECTION_DB_COLUMNS.links).toEqual({ siteUrl: "site_url", discordUrl: "discord_url", connectUrl: "connect_url", loginUrl: "login_url", botInviteUrl: "bot_invite_url" });
    expect(SECTION_VALUE_KEYS.nav).toEqual(["navLinks"]);
    expect(SECTION_DB_COLUMNS.nav).toEqual({ navLinks: "nav_links" });
    expect(SECTION_VALUE_KEYS.context).toEqual(["contextMenuItems"]);
    expect(SECTION_DB_COLUMNS.context).toEqual({ contextMenuItems: "context_menu" });
    expect(SECTION_VALUE_KEYS.landing).toEqual([
      "heroLineOne",
      "heroLineTwo",
      "heroLead",
      "aboutKicker",
      "aboutTitle",
      "aboutLead",
      "aboutText",
      "cityKicker",
      "cityTitle",
      "citySubtitle",
      "paths",
      "stepsKicker",
      "stepsTitle",
      "stepsSubtitle",
      "steps",
      "joinKicker",
      "joinTitle",
      "joinText",
      "ctaDiscordLabel",
      "ctaConnectLabel",
      "directConnectLabel",
      "factStatusLabel",
      "factHostLabel",
    ]);
    expect(SECTION_DB_COLUMNS.landing).toEqual({
      heroLineOne: "hero_line_one",
      heroLineTwo: "hero_line_two",
      heroLead: "hero_lead",
      aboutKicker: "about_kicker",
      aboutTitle: "about_title",
      aboutLead: "about_lead",
      aboutText: "about_text",
      cityKicker: "city_kicker",
      cityTitle: "city_title",
      citySubtitle: "city_subtitle",
      paths: "paths",
      stepsKicker: "steps_kicker",
      stepsTitle: "steps_title",
      stepsSubtitle: "steps_subtitle",
      steps: "steps",
      joinKicker: "join_kicker",
      joinTitle: "join_title",
      joinText: "join_text",
      ctaDiscordLabel: "cta_discord_label",
      ctaConnectLabel: "cta_connect_label",
      directConnectLabel: "direct_connect_label",
      factStatusLabel: "fact_status_label",
      factHostLabel: "fact_host_label",
    });
    expect(SECTION_VALUE_KEYS.landing).not.toContain("tourTitle");
    expect(SECTION_DB_COLUMNS.landing).not.toHaveProperty("tourTitle");
    expect(SECTION_VALUE_KEYS.tour).toEqual([
      "tourKicker",
      "tourTitle",
      "tourSubtitle",
      "tourItems",
    ]);
    expect(SECTION_DB_COLUMNS.tour).toEqual({
      tourKicker: "tour_kicker",
      tourTitle: "tour_title",
      tourSubtitle: "tour_subtitle",
      tourItems: "tour_items",
    });
  });

  it("reports dropped nav links and fallback restoration as warnings", () => {
    const result = normalizeSiteCustomizationSection(
      "nav",
      { navLinks: [{ label: "Apply", href: "/apply" }, { label: "Bad", href: "javascript:alert(1)" }] },
      fallback
    );
    expect(result.values.navLinks).toEqual([{ label: "Apply", href: "/apply", external: false }]);
    expect(result.warnings).toContain("Nav link 2 was skipped: a label and safe URL are required.");

    const cleared = normalizeSiteCustomizationSection("nav", { navLinks: [] }, fallback);
    expect(cleared.values.navLinks).toEqual([]);
    expect(cleared.warnings).toEqual([]);
  });

  it("reports dropped quick menu items and fallback restoration as warnings", () => {
    const result = normalizeSiteCustomizationSection(
      "context",
      {
        contextMenu: [
          { label: "Status", href: "/status" },
          { label: "Dangerous", href: "javascript:alert(1)" },
          { label: "Nothing" },
        ],
      },
      fallback
    );

    expect(result.values.contextMenuItems).toEqual([
      { id: "status", label: "Status", href: "/status", external: false },
    ]);
    expect(result.warnings).toContain("Quick menu item 2 was skipped: a label and URL/action are required.");
    expect(result.warnings).toContain("Quick menu item 3 was skipped: a label and URL/action are required.");

    const cleared = normalizeSiteCustomizationSection("context", { contextMenu: [] }, fallback);
    expect(cleared.values.contextMenuItems).toEqual([]);
    expect(cleared.warnings).toEqual([]);
  });

  it("reports dropped content items and fallback restoration as warnings", () => {
    const tour = normalizeSiteCustomizationSection(
      "tour",
      {
        tourItems: [
          { title: "Streets", description: "Atmosphere" },
          { title: "", description: "ignored" },
        ],
      },
      fallback
    );

    expect(tour.values.tourItems).toEqual([{ title: "Streets", description: "Atmosphere" }]);
    expect(tour.warnings).toContain("Tour stop 2 was skipped: title and description are required.");

    const paths = normalizeSiteCustomizationSection(
      "landing",
      { paths: [{ title: "First", description: "Details" }, { title: "Empty" }] },
      fallback
    );
    expect(paths.values.paths).toEqual([{ title: "First", description: "Details" }]);
    expect(paths.warnings).toEqual(["City path 2 was skipped: title and description are required."]);

    const steps = normalizeSiteCustomizationSection(
      "landing",
      { steps: [] },
      fallback
    );
    expect(steps.values.steps).toEqual(DEFAULT_SITE_CONFIG.steps);
    expect(steps.warnings).toContain("Getting-started steps were reset to defaults because none were valid.");
    expect(normalizeSiteCustomizationSection("tour", { tourItems: [] }, fallback).warnings).toContain(
      "Tour stops were reset to defaults because none were valid."
    );
  });

  it("reports landing strings restored from empty input and shortened to their caps", () => {
    const result = normalizeSiteCustomizationSection(
      "landing",
      {
        heroLineOne: "   ",
        aboutTitle: "x".repeat(121),
        joinKicker: "   ",
        ctaConnectLabel: "y".repeat(61),
        factHostLabel: "z".repeat(61),
      },
      fallback
    );

    expect(result.values.heroLineOne).toBe(DEFAULT_SITE_CONFIG.heroLineOne);
    expect(result.values.aboutTitle).toBe("x".repeat(120));
    expect(result.warnings).toContain("Hero first line was reset to the saved value because it was empty.");
    expect(result.warnings).toContain("About title was shortened to 120 characters.");
    expect(result.warnings).toContain("Join kicker was reset to the saved value because it was empty.");
    expect(result.warnings).toContain("Connect button label was shortened to 60 characters.");
    expect(result.warnings).toContain("Host fact label was shortened to 60 characters.");
  });

  it("reports maintenance strings and ignores omitted keys and the maintenance flag", () => {
    const result = normalizeSiteCustomizationSection(
      "maintenance",
      {
        maintenanceEnabled: true,
        maintenanceTitle: "  ",
        maintenanceMessage: "m".repeat(501),
        maintenanceEta: "  ",
      },
      fallback
    );

    expect(result.values).toEqual({
      maintenanceTitle: DEFAULT_SITE_CONFIG.maintenanceTitle,
      maintenanceMessage: "m".repeat(500),
      maintenanceEta: DEFAULT_SITE_CONFIG.maintenanceEta,
    });
    // maintenanceEta default is empty, so no "reset to saved value" warning (plan rule).
    expect(result.warnings).toEqual([
      "Maintenance title was reset to the saved value because it was empty.",
      "Maintenance message was shortened to 500 characters.",
    ]);

    expect(normalizeSiteCustomizationSection("nav", {}, fallback)).toEqual({ values: {}, warnings: [] });
    expect(normalizeSiteCustomizationSection("maintenance", { maintenanceEnabled: true }, fallback)).toEqual({
      values: {},
      warnings: [],
    });
    expect(
      normalizeSiteCustomizationSection("nav", { heroLineOne: "Wrong section", navLinks: [] }, fallback).values
    ).not.toHaveProperty("heroLineOne");
  });

  it("normalizes configurable external destinations and permits clearing an optional bot invite", () => {
    const result = normalizeSiteCustomization({
      siteUrl: "https://phoenixrp.example",
      discordUrl: "https://discord.gg/example",
      connectUrl: "fivem://connect/example",
      loginUrl: "/api/auth/login",
      botInviteUrl: "",
    }, fallback);
    expect(result.siteUrl).toBe("https://phoenixrp.example");
    expect(result.discordUrl).toBe("https://discord.gg/example");
    expect(result.connectUrl).toBe("fivem://connect/example");
    expect(result.loginUrl).toBe("/api/auth/login");
    expect(result.botInviteUrl).toBe("");

    const unsafe = normalizeSiteCustomization({ discordUrl: "javascript:alert(1)", siteUrl: "/relative" }, fallback);
    expect(unsafe.discordUrl).toBe(fallback.discordUrl);
    expect(unsafe.siteUrl).toBe(fallback.siteUrl);
  });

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

  it("respects explicit external-tab choices and infers them when omitted", () => {
    const result = normalizeSiteCustomization({
      navLinks: [
        { label: "External default", href: "https://example.com" },
        { label: "Same tab", href: "https://example.org", external: false },
      ],
    }, fallback);
    expect(result.navLinks).toEqual([
      { label: "External default", href: "https://example.com", external: true },
      { label: "Same tab", href: "https://example.org", external: false },
    ]);
  });

  it("warns when a configurable destination contains an unsafe URL", () => {
    const result = normalizeSiteCustomizationSection("links", {
      discordUrl: "javascript:alert(1)",
    }, fallback);
    expect(result.values.discordUrl).toBe(fallback.discordUrl);
    expect(result.warnings).toContain(
      "Discord invite was not changed because the URL is invalid or uses an unsupported scheme."
    );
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
