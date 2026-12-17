import { describe, expect, it } from "vitest";
import {
  DEFAULT_SITE_CONFIG,
  formatSiteText,
  validSiteUrl,
} from "@/lib/site-config";

describe("site config helpers", () => {
  it("replaces community name placeholders", () => {
    const site = {
      siteName: "Example Roleplay",
      siteShortName: "Example RP",
    };

    expect(formatSiteText("Welcome to {site} from {short}", site)).toBe(
      "Welcome to Example Roleplay from Example RP"
    );
  });

  it("falls back to the default URL when the configured value is invalid", () => {
    expect(validSiteUrl("https://example.com/")).toBe("https://example.com");
    expect(validSiteUrl("not a url")).toBe(DEFAULT_SITE_CONFIG.siteUrl);
  });

  it("provides shared labels for header, footer and menus", () => {
    expect(DEFAULT_SITE_CONFIG.uiLabels.joinDiscord).toBe("Join Discord");
    expect(DEFAULT_SITE_CONFIG.uiLabels.loginWithDiscord).toBe("Login with Discord");
    expect(DEFAULT_SITE_CONFIG.uiLabels.mobileNav).toBe("Mobile navigation");
  });
});
