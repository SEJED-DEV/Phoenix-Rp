export type SiteContentItem = {
  title: string;
  description: string;
};

/** Shared navigation and action labels used across header, footer and menus. */
export type SiteUiLabels = {
  home: string;
  about: string;
  city: string;
  join: string;
  docs: string;
  changelog: string;
  privacy: string;
  terms: string;
  discord: string;
  connect: string;
  login: string;
  loginWithDiscord: string;
  joinDiscord: string;
  theme: string;
  quickMenu: string;
  copyConnectCode: string;
  connectCodeCopied: string;
  backToTop: string;
  openMenu: string;
  primaryNav: string;
  footerNav: string;
  mobileNav: string;
  serverSpecs: string;
  bannerAlt: string;
};

export const DEFAULT_UI_LABELS: SiteUiLabels = {
  home: "Home",
  about: "About",
  city: "The city",
  join: "Join",
  docs: "Docs",
  changelog: "Changelog",
  privacy: "Privacy",
  terms: "Terms",
  discord: "Discord",
  connect: "Connect",
  login: "Login",
  loginWithDiscord: "Login with Discord",
  joinDiscord: "Join Discord",
  theme: "Theme",
  quickMenu: "Quick menu",
  copyConnectCode: "Copy connect code",
  connectCodeCopied: "Connect code copied",
  backToTop: "Back to top",
  openMenu: "Open menu",
  primaryNav: "Primary",
  footerNav: "Footer",
  mobileNav: "Mobile navigation",
  serverSpecs: "Server specifications",
  bannerAlt: "community banner",
};

export type NavLinkItem = { label: string; href: string; external?: boolean };

export type ContextMenuItem = {
  id: string;
  label: string;
  href?: string;
  action?: "copy_connect" | "refresh" | "back" | "scroll_top";
  external?: boolean;
};

export type SiteConfig = {
  siteName: string;
  siteShortName: string;
  siteUrl: string;
  tagline: string;
  metadataTitleSuffix: string;
  metadataDescriptionPrefix: string;
  metadataKeywords: string[];
  locale: string;
  uiLabels: SiteUiLabels;
  discordUrl: string;
  connectUrl: string;
  connectCode: string;
  loginUrl: string;
  logoUrl: string;
  faviconUrl: string;
  heroVideoUrl: string;
  heroPosterUrl: string;
  bannerUrl: string;
  serverStatusLabel: string;
  serverHost: string;
  statPlatformLabel: string;
  statPlatformValue: string;
  statSlotsLabel: string;
  statSlotsValue: string;
  statRegionLabel: string;
  statRegionValue: string;
  statFrameworkLabel: string;
  statFrameworkValue: string;
  footerYear: string;
  heroLineOne: string;
  heroLineTwo: string;
  heroLead: string;
  aboutKicker: string;
  aboutTitle: string;
  aboutLead: string;
  aboutText: string;
  cityKicker: string;
  cityTitle: string;
  citySubtitle: string;
  paths: SiteContentItem[];
  stepsKicker: string;
  stepsTitle: string;
  stepsSubtitle: string;
  steps: SiteContentItem[];
  joinKicker: string;
  joinTitle: string;
  joinText: string;
  ctaDiscordLabel: string;
  ctaConnectLabel: string;
  directConnectLabel: string;
  factStatusLabel: string;
  factHostLabel: string;
  botTitle: string;
  botDescription: string;
  botInviteUrl: string;
  tourKicker: string;
  tourTitle: string;
  tourSubtitle: string;
  tourItems: SiteContentItem[];
  maintenanceEnabled: boolean;
  maintenanceTitle: string;
  maintenanceMessage: string;
  maintenanceEta: string;
  navLinks: NavLinkItem[];
  contextMenuItems: ContextMenuItem[];
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  siteName: "Tunisian Phoenix RP",
  siteShortName: "Phoenix RP",
  siteUrl: "https://phoenixrp.online",
  tagline: "Born from fire, built by the community.",
  metadataTitleSuffix: "FiveM Roleplay Community",
  metadataDescriptionPrefix: "{site} is a FiveM roleplay community.",
  metadataKeywords: ["FiveM", "GTA RP", "Tunisia", "roleplay"],
  locale: "en_US",
  uiLabels: DEFAULT_UI_LABELS,
  discordUrl: "https://discord.gg/rapZCCQBv",
  connectUrl: "fivem://connect/phoenixrp.venice-hosting.com",
  connectCode: "phoenixrp.venice-hosting.com",
  // Real Discord OAuth/login URL should be set in site_settings.login_url.
  loginUrl: "/api/auth/login",
  logoUrl: "/images/logo.webp",
  faviconUrl: "/images/logo.webp",
  heroVideoUrl: "/videos/hero-loop.mp4",
  heroPosterUrl: "/images/hero-poster.jpg",
  bannerUrl: "/images/banner.webp",
  serverStatusLabel: "Server Online",
  serverHost: "phoenixrp.venice-hosting.com",
  statPlatformLabel: "Platform",
  statPlatformValue: "FiveM",
  statSlotsLabel: "Server slots",
  statSlotsValue: "128",
  statRegionLabel: "Region",
  statRegionValue: "Tunisia",
  statFrameworkLabel: "Framework",
  statFrameworkValue: "Custom",
  footerYear: "2026",
  heroLineOne: "Rise from",
  heroLineTwo: "the ashes.",
  heroLead:
    "A serious roleplay community with a custom framework, tuned performance, and stories that stay with you.",
  aboutKicker: "About the city",
  aboutTitle: "More than a server. A community.",
  aboutLead:
    "{site} is a FiveM roleplay community built on passion, authenticity, and the spirit of Tunisia.",
  aboutText:
    "A custom framework keeps the city smooth and the roleplay deep. Whether you're protecting the city, saving lives, or building an empire, there is a place for you here.",
  cityKicker: "Life in the city",
  cityTitle: "Choose your path.",
  citySubtitle: "Four ways to write your story. One community behind all of them.",
  paths: [
    {
      title: "Law enforcement",
      description:
        "Protect the city and uphold the law. Bring order to the streets with discipline and purpose.",
    },
    {
      title: "Emergency services",
      description:
        "Answer the call when it matters most. Save lives and keep the city standing.",
    },
    {
      title: "Civilian life",
      description:
        "Build a name, a business, and a story of your own. The city is what you make of it.",
    },
    {
      title: "The underground",
      description:
        "Take risks, build an empire, and carve out your place in the shadows.",
    },
  ],
  stepsKicker: "Getting started",
  stepsTitle: "From first click to first story.",
  stepsSubtitle: "Three steps, one evening. The rest is up to you.",
  steps: [
    {
      title: "Join the community",
      description: "Open Discord, read the rules, and meet the people behind the city.",
    },
    {
      title: "Find your place",
      description:
        "Apply for the job that fits your story — serve the city, build a life, or run the underground.",
    },
    {
      title: "Rise from the ashes",
      description: "Log in, meet your neighbors, and make a mark that outlasts the wipe.",
    },
  ],
  joinKicker: "Join {short}",
  joinTitle: "Ready to rise?",
  joinText:
    "The city is waiting. Join the Discord, meet the community, and start building your story with {site}.",
  ctaDiscordLabel: "Join the Discord",
  ctaConnectLabel: "Connect to server",
  directConnectLabel: "Direct connect",
  factStatusLabel: "Status",
  factHostLabel: "Host",
  botTitle: "",
  botDescription: "",
  botInviteUrl: "",
  tourKicker: "Take the tour",
  tourTitle: "See the city before you fly in.",
  tourSubtitle: "A quick look at the vibe, the paths, and what makes Phoenix RP worth your next story.",
  tourItems: [
    { title: "Cinematic streets", description: "A serious RP city built around atmosphere, story, and memorable scenes." },
    { title: "Real opportunities", description: "Legal jobs, businesses, and criminal paths that all leave room for real roleplay." },
    { title: "Built for community", description: "Active staff, clear rules, and a city that keeps improving with player feedback." },
  ],
  maintenanceEnabled: false,
  maintenanceTitle: "We'll be right back.",
  maintenanceMessage: "Phoenix RP is getting an update. Join Discord for live status and we'll be back online soon.",
  maintenanceEta: "",
  navLinks: [
    { label: "About", href: "/#about" },
    { label: "The city", href: "/#city" },
    { label: "Join", href: "/#join" },
    { label: "Docs", href: "/docs" },
    { label: "Changelog", href: "/changelog" },
    { label: "Join Discord", href: "https://discord.gg/rapZCCQBv", external: true },
  ],
  contextMenuItems: [
    { id: "home", label: "Home", href: "/" },
    { id: "join", label: "Join", href: "/#join" },
    { id: "docs", label: "Docs", href: "/docs" },
    { id: "discord", label: "Join Discord", href: "https://discord.gg/rapZCCQBv", external: true },
    { id: "copy", label: "Copy connect code", action: "copy_connect" },
    { id: "top", label: "Back to top", action: "scroll_top" },
  ],
};

export function formatSiteText(
  text: string,
  site: Pick<SiteConfig, "siteName" | "siteShortName">
): string {
  return text
    .replaceAll("{site}", site.siteName)
    .replaceAll("{short}", site.siteShortName);
}

/** Returns a usable absolute site URL or the safe default. */
export function validSiteUrl(value: string): string {
  try {
    return new URL(value).toString().replace(/\/$/, "");
  } catch {
    return DEFAULT_SITE_CONFIG.siteUrl;
  }
}
