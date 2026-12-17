export type SiteContentItem = {
  title: string;
  description: string;
};

export type DocSection = {
  title: string;
  content: string[];
};

/** Shared navigation and action labels used across header, footer and menus. */
export type SiteUiLabels = {
  home: string;
  about: string;
  city: string;
  join: string;
  docs: string;
  changelog: string;
  rules: string;
  tutorial: string;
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
  rules: "Rules",
  tutorial: "Tutorial",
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
  rules: DocSection[];
  tutorials: DocSection[];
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
  rules: [
    { title: "General Rules", content: [
      "Respect all players and staff. Harassment, hate speech, or discrimination is not tolerated.",
      "No metagaming, powergaming, or exploiting bugs/glitches. Report issues to staff.",
      "Keep roleplay realistic and immersive. Value your character's life (Fear RP).",
      "Do not combat log or disconnect to avoid RP consequences.",
      "Staff decisions are final in-game; use proper channels for appeals."
    ]},
    { title: "RP Standards", content: [
      "Use clear in-character communication when in RP situations.",
      "Random Deathmatch (RDM) and Vehicle Deathmatch (VDM) are forbidden.",
      "New Life Rule (NLR): after death you forget the events leading to it.",
      "Follow server-specific job and faction rules when applicable."
    ]}
  ],
  tutorials: [
    { title: "Getting Started", content: [
      "Join the Discord and read the rules before entering the city.",
      "Connect using the server address shown on the home page.",
      "Create your character and choose a path that fits your story.",
      "Ask staff or community members if you need help getting started."
    ]},
    { title: "Staff Panel", content: [
      "Log in with Discord to access your profile and notifications.",
      "Staff members with access can open the Control Center from the account menu.",
      "Roles and permissions are managed from the staff panel (Owner is locked)."
    ]}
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
