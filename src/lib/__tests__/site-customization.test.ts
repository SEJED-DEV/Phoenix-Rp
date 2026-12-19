import { describe, expect, it } from "vitest";
import { normalizeSiteCustomization } from "@/lib/site-customization";
import { DEFAULT_SITE_CONFIG } from "@/lib/site-config";

const fallback = {
  maintenanceEnabled: DEFAULT_SITE_CONFIG.maintenanceEnabled,
  maintenanceTitle: DEFAULT_SITE_CONFIG.maintenanceTitle,
  maintenanceMessage: DEFAULT_SITE_CONFIG.maintenanceMessage,
  maintenanceEta: DEFAULT_SITE_CONFIG.maintenanceEta,
  navLinks: DEFAULT_SITE_CONFIG.navLinks,
  contextMenuItems: DEFAULT_SITE_CONFIG.contextMenuItems,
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
});
