import type {
  ContextMenuItem,
  NavLinkItem,
  SiteConfig,
  SiteContentItem,
} from "@/lib/site-config";

export type SiteCustomizationValues = Pick<
  SiteConfig,
  | "maintenanceEnabled"
  | "maintenanceTitle"
  | "maintenanceMessage"
  | "maintenanceEta"
  | "siteUrl"
  | "discordUrl"
  | "connectUrl"
  | "loginUrl"
  | "botInviteUrl"
  | "navLinks"
  | "contextMenuItems"
  | "heroLineOne"
  | "heroLineTwo"
  | "heroLead"
  | "aboutKicker"
  | "aboutTitle"
  | "aboutLead"
  | "aboutText"
  | "cityKicker"
  | "cityTitle"
  | "citySubtitle"
  | "paths"
  | "stepsKicker"
  | "stepsTitle"
  | "stepsSubtitle"
  | "steps"
  | "joinKicker"
  | "joinTitle"
  | "joinText"
  | "ctaDiscordLabel"
  | "ctaConnectLabel"
  | "directConnectLabel"
  | "factStatusLabel"
  | "factHostLabel"
  | "tourKicker"
  | "tourTitle"
  | "tourSubtitle"
  | "tourItems"
>;

type SiteCustomizationInput = {
  maintenanceEnabled?: unknown;
  maintenanceTitle?: unknown;
  maintenanceMessage?: unknown;
  maintenanceEta?: unknown;
  siteUrl?: unknown;
  discordUrl?: unknown;
  connectUrl?: unknown;
  loginUrl?: unknown;
  botInviteUrl?: unknown;
  navLinks?: unknown;
  contextMenu?: unknown;
  heroLineOne?: unknown;
  heroLineTwo?: unknown;
  heroLead?: unknown;
  aboutKicker?: unknown;
  aboutTitle?: unknown;
  aboutLead?: unknown;
  aboutText?: unknown;
  cityKicker?: unknown;
  cityTitle?: unknown;
  citySubtitle?: unknown;
  paths?: unknown;
  stepsKicker?: unknown;
  stepsTitle?: unknown;
  stepsSubtitle?: unknown;
  steps?: unknown;
  joinKicker?: unknown;
  joinTitle?: unknown;
  joinText?: unknown;
  ctaDiscordLabel?: unknown;
  ctaConnectLabel?: unknown;
  directConnectLabel?: unknown;
  factStatusLabel?: unknown;
  factHostLabel?: unknown;
  tourKicker?: unknown;
  tourTitle?: unknown;
  tourSubtitle?: unknown;
  tourItems?: unknown;
};

const CONTEXT_ACTIONS: ContextMenuItem["action"][] = [
  "copy_connect",
  "refresh",
  "back",
  "scroll_top",
];

function pickString(value: unknown, fallback: string, max = 160) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : fallback;
}

function pickBool(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function safeHref(value: unknown) {
  if (typeof value !== "string") return "";
  const href = value.trim();
  if (!href || href.length > 200) return "";
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (/^(https?:|mailto:|fivem:|discord:)/i.test(href)) return href;
  return "";
}

function normalizeHttpUrl(value: unknown, fallback: string) {
  if (typeof value !== "string" || !value.trim()) return fallback;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString().replace(/\/$/, "") : fallback;
  } catch {
    return fallback;
  }
}

function normalizeUrl(value: unknown, fallback: string, allowEmpty: boolean) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed && allowEmpty) return "";
  return safeHref(trimmed) || fallback;
}

function slug(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "item"
  );
}

function normalizeNavLinks(value: unknown, fallback: NavLinkItem[]) {
  if (!Array.isArray(value)) return fallback;
  const links = value
    .map((entry): NavLinkItem | null => {
      if (!entry || typeof entry !== "object") return null;
      const row = entry as Record<string, unknown>;
      const label = pickString(row.label, "", 40);
      const href = safeHref(row.href);
      if (!label || !href) return null;
      return { label, href, external: typeof row.external === "boolean" ? row.external : !href.startsWith("/") };
    })
    .filter((item): item is NavLinkItem => item !== null)
    .slice(0, 8);
  return links;
}

function normalizeContextMenu(value: unknown, fallback: ContextMenuItem[]) {
  if (!Array.isArray(value)) return fallback;
  const items = value
    .map((entry): ContextMenuItem | null => {
      if (!entry || typeof entry !== "object") return null;
      const row = entry as Record<string, unknown>;
      const label = pickString(row.label, "", 40);
      if (!label) return null;
      const id = pickString(row.id, slug(label), 40);
      const href = safeHref(row.href);
      const action = CONTEXT_ACTIONS.find((candidate) => candidate === row.action);
      if (!href && !action) return null;
      const item: ContextMenuItem = {
        id,
        label,
        external: typeof row.external === "boolean" ? row.external : (!!href && !href.startsWith("/")),
      };
      if (href) item.href = href;
      if (action) item.action = action;
      return item;
    })
    .filter((item): item is ContextMenuItem => item !== null)
    .slice(0, 10);
  return items;
}

function normalizeContentItems(
  value: unknown,
  fallback: SiteContentItem[],
  max = 8
) {
  if (!Array.isArray(value)) return fallback;
  const items = value
    .map((entry): SiteContentItem | null => {
      if (!entry || typeof entry !== "object") return null;
      const row = entry as Record<string, unknown>;
      const title = pickString(row.title, "", 120);
      const description = pickString(row.description, "", 500);
      if (!title || !description) return null;
      return { title, description };
    })
    .filter((item): item is SiteContentItem => item !== null)
    .slice(0, max);
  return items.length ? items : fallback;
}

export function normalizeSiteCustomization(
  input: SiteCustomizationInput,
  fallback: SiteCustomizationValues
): SiteCustomizationValues {
  return {
    maintenanceEnabled: pickBool(input.maintenanceEnabled, fallback.maintenanceEnabled),
    maintenanceTitle: pickString(
      input.maintenanceTitle,
      fallback.maintenanceTitle,
      120
    ),
    maintenanceMessage: pickString(
      input.maintenanceMessage,
      fallback.maintenanceMessage,
      500
    ),
    maintenanceEta: pickString(input.maintenanceEta, fallback.maintenanceEta, 80),
    siteUrl: normalizeHttpUrl(input.siteUrl, fallback.siteUrl),
    discordUrl: normalizeUrl(input.discordUrl, fallback.discordUrl, false),
    connectUrl: normalizeUrl(input.connectUrl, fallback.connectUrl, false),
    loginUrl: normalizeUrl(input.loginUrl, fallback.loginUrl, false),
    botInviteUrl: normalizeUrl(input.botInviteUrl, fallback.botInviteUrl, true),
    navLinks: normalizeNavLinks(input.navLinks, fallback.navLinks),
    contextMenuItems: normalizeContextMenu(input.contextMenu, fallback.contextMenuItems),
    heroLineOne: pickString(input.heroLineOne, fallback.heroLineOne, 80),
    heroLineTwo: pickString(input.heroLineTwo, fallback.heroLineTwo, 80),
    heroLead: pickString(input.heroLead, fallback.heroLead, 500),
    aboutKicker: pickString(input.aboutKicker, fallback.aboutKicker, 80),
    aboutTitle: pickString(input.aboutTitle, fallback.aboutTitle, 120),
    aboutLead: pickString(input.aboutLead, fallback.aboutLead, 500),
    aboutText: pickString(input.aboutText, fallback.aboutText, 700),
    cityKicker: pickString(input.cityKicker, fallback.cityKicker, 80),
    cityTitle: pickString(input.cityTitle, fallback.cityTitle, 120),
    citySubtitle: pickString(input.citySubtitle, fallback.citySubtitle, 300),
    paths: normalizeContentItems(input.paths, fallback.paths),
    stepsKicker: pickString(input.stepsKicker, fallback.stepsKicker, 80),
    stepsTitle: pickString(input.stepsTitle, fallback.stepsTitle, 120),
    stepsSubtitle: pickString(input.stepsSubtitle, fallback.stepsSubtitle, 300),
    steps: normalizeContentItems(input.steps, fallback.steps),
    joinKicker: pickString(input.joinKicker, fallback.joinKicker, 80),
    joinTitle: pickString(input.joinTitle, fallback.joinTitle, 120),
    joinText: pickString(input.joinText, fallback.joinText, 500),
    ctaDiscordLabel: pickString(input.ctaDiscordLabel, fallback.ctaDiscordLabel, 60),
    ctaConnectLabel: pickString(input.ctaConnectLabel, fallback.ctaConnectLabel, 60),
    directConnectLabel: pickString(
      input.directConnectLabel,
      fallback.directConnectLabel,
      60
    ),
    factStatusLabel: pickString(input.factStatusLabel, fallback.factStatusLabel, 60),
    factHostLabel: pickString(input.factHostLabel, fallback.factHostLabel, 60),
    tourKicker: pickString(input.tourKicker, fallback.tourKicker, 80),
    tourTitle: pickString(input.tourTitle, fallback.tourTitle, 120),
    tourSubtitle: pickString(input.tourSubtitle, fallback.tourSubtitle, 300),
    tourItems: normalizeContentItems(input.tourItems, fallback.tourItems),
  };
}

export const SITE_CUSTOMIZATION_SECTIONS = [
  "maintenance",
  "links",
  "nav",
  "context",
  "landing",
  "tour",
] as const;

export type SiteCustomizationSection = (typeof SITE_CUSTOMIZATION_SECTIONS)[number];

export const SECTION_VALUE_KEYS: Record<
  SiteCustomizationSection,
  readonly (keyof SiteCustomizationValues)[]
> = {
  maintenance: ["maintenanceTitle", "maintenanceMessage", "maintenanceEta"],
  links: ["siteUrl", "discordUrl", "connectUrl", "loginUrl", "botInviteUrl"],
  nav: ["navLinks"],
  context: ["contextMenuItems"],
  landing: [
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
  ],
  tour: ["tourKicker", "tourTitle", "tourSubtitle", "tourItems"],
};

export const SECTION_DB_COLUMNS = {
  maintenance: {
    maintenanceTitle: "maintenance_title",
    maintenanceMessage: "maintenance_message",
    maintenanceEta: "maintenance_eta",
  },
  links: {
    siteUrl: "site_url",
    discordUrl: "discord_url",
    connectUrl: "connect_url",
    loginUrl: "login_url",
    botInviteUrl: "bot_invite_url",
  },
  nav: { navLinks: "nav_links" },
  context: { contextMenuItems: "context_menu" },
  landing: {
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
  },
  tour: {
    tourKicker: "tour_kicker",
    tourTitle: "tour_title",
    tourSubtitle: "tour_subtitle",
    tourItems: "tour_items",
  },
} as const satisfies Record<SiteCustomizationSection, Partial<Record<keyof SiteCustomizationValues, string>>>;

type StringField = { label: string; max: number };

const STRING_FIELDS: Partial<Record<keyof SiteCustomizationValues, StringField>> = {
  maintenanceTitle: { label: "Maintenance title", max: 120 },
  maintenanceMessage: { label: "Maintenance message", max: 500 },
  maintenanceEta: { label: "Estimated return", max: 80 },
  heroLineOne: { label: "Hero first line", max: 80 },
  heroLineTwo: { label: "Hero second line", max: 80 },
  heroLead: { label: "Hero lead", max: 500 },
  aboutKicker: { label: "About kicker", max: 80 },
  aboutTitle: { label: "About title", max: 120 },
  aboutLead: { label: "About lead", max: 500 },
  aboutText: { label: "About text", max: 700 },
  cityKicker: { label: "City kicker", max: 80 },
  cityTitle: { label: "City title", max: 120 },
  citySubtitle: { label: "City subtitle", max: 300 },
  stepsKicker: { label: "Getting-started kicker", max: 80 },
  stepsTitle: { label: "Getting-started title", max: 120 },
  stepsSubtitle: { label: "Getting-started subtitle", max: 300 },
  joinKicker: { label: "Join kicker", max: 80 },
  joinTitle: { label: "Join title", max: 120 },
  joinText: { label: "Join text", max: 500 },
  ctaDiscordLabel: { label: "Discord button label", max: 60 },
  ctaConnectLabel: { label: "Connect button label", max: 60 },
  directConnectLabel: { label: "Direct-connect label", max: 60 },
  factStatusLabel: { label: "Status fact label", max: 60 },
  factHostLabel: { label: "Host fact label", max: 60 },
  tourKicker: { label: "Tour kicker", max: 80 },
  tourTitle: { label: "Tour title", max: 120 },
  tourSubtitle: { label: "Tour subtitle", max: 300 },
};

function isValidNavLinkEntry(entry: unknown) {
  if (!entry || typeof entry !== "object") return false;
  const row = entry as Record<string, unknown>;
  return Boolean(pickString(row.label, "", 40) && safeHref(row.href));
}

function isValidContextItemEntry(entry: unknown) {
  if (!entry || typeof entry !== "object") return false;
  const row = entry as Record<string, unknown>;
  if (!pickString(row.label, "", 40)) return false;
  const action = CONTEXT_ACTIONS.find((candidate) => candidate === row.action);
  return Boolean(safeHref(row.href) || action);
}

function isValidContentItemEntry(entry: unknown) {
  if (!entry || typeof entry !== "object") return false;
  const row = entry as Record<string, unknown>;
  return Boolean(pickString(row.title, "", 120) && pickString(row.description, "", 500));
}


function sameItems<T>(left: T[], right: T[]): boolean {
  return left.length === right.length && left.every(
    (item, index) => JSON.stringify(item) === JSON.stringify(right[index])
  );
}

function droppedIndexes(value: unknown, isValid: (entry: unknown) => boolean): number[] {
  if (!Array.isArray(value)) return [];
  return value.reduce<number[]>((indexes, entry, index) => {
    if (!isValid(entry)) indexes.push(index);
    return indexes;
  }, []);
}

function contentListWarnings(
  value: unknown,
  normalized: SiteContentItem[],
  fallback: SiteContentItem[],
  label: string
): string[] {
  if (!Array.isArray(value)) return [];
  const indexes = droppedIndexes(value, isValidContentItemEntry);
  const itemCount = value.length;
  const warnings = indexes.map(
    (index) => `${label} ${index + 1} was skipped: title and description are required.`
  );
  if (sameItems(normalized, fallback) && (itemCount === 0 || indexes.length === itemCount)) {
    warnings.push(`${label}s were reset to defaults because none were valid.`);
  }
  return warnings;
}

function listWarnings(
  key: keyof SiteCustomizationValues,
  input: SiteCustomizationInput,
  normalized: SiteCustomizationValues,
  fallback: SiteCustomizationValues
): string[] {
  switch (key) {
    case "navLinks": {
      if (!Array.isArray(input.navLinks)) return [];
      const indexes = droppedIndexes(input.navLinks, isValidNavLinkEntry);
      const itemCount = input.navLinks.length;
      const warnings = indexes.map(
        (index) => `Nav link ${index + 1} was skipped: a label and safe URL are required.`
      );
      if (indexes.length > 0 && itemCount > 0 && indexes.length === itemCount) {
        warnings.push("All navigation links were invalid; the saved navigation is now empty.");
      }
      return warnings;
    }
    case "contextMenuItems": {
      if (!Array.isArray(input.contextMenu)) return [];
      const indexes = droppedIndexes(input.contextMenu, isValidContextItemEntry);
      const itemCount = input.contextMenu.length;
      const warnings = indexes.map(
        (index) => `Quick menu item ${index + 1} was skipped: a label and URL/action are required.`
      );
      if (indexes.length > 0 && itemCount > 0 && indexes.length === itemCount) {
        warnings.push("All quick menu items were invalid; the saved menu is now empty.");
      }
      return warnings;
    }
    case "paths":
      return contentListWarnings(input.paths, normalized.paths, fallback.paths, "City path");
    case "steps":
      return contentListWarnings(input.steps, normalized.steps, fallback.steps, "Getting-started step");
    case "tourItems":
      return contentListWarnings(input.tourItems, normalized.tourItems, fallback.tourItems, "Tour stop");
    default:
      return [];
  }
}

function urlWarnings(
  key: keyof SiteCustomizationValues,
  input: SiteCustomizationInput
): string[] {
  if (!["siteUrl", "discordUrl", "connectUrl", "loginUrl", "botInviteUrl"].includes(key as string)) return [];
  if (!Object.prototype.hasOwnProperty.call(input, key)) return [];
  const value = (input as Record<string, unknown>)[key];
  if (typeof value !== "string") return [];
  if (key === "botInviteUrl" && !value.trim()) return [];
  const valid = key === "siteUrl"
    ? (() => { try { const url = new URL(value.trim()); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; } })()
    : Boolean(safeHref(value));
  if (!valid) {
    const labels: Record<string, string> = {
      siteUrl: "Canonical site URL",
      discordUrl: "Discord invite",
      connectUrl: "FiveM connect destination",
      loginUrl: "Login destination",
      botInviteUrl: "Bot invite",
    };
    return [`${labels[key]} was not changed because the URL is invalid or uses an unsupported scheme.`];
  }
  return [];
}

function stringWarnings(
  key: keyof SiteCustomizationValues,
  input: SiteCustomizationInput,
  fallback: SiteCustomizationValues
): string[] {
  const field = STRING_FIELDS[key];
  if (!field || !Object.prototype.hasOwnProperty.call(input, key)) return [];
  const value = (input as Record<string, unknown>)[key];
  if (typeof value !== "string") return [];

  const trimmed = value.trim();
  const saved = fallback[key];
  const warnings: string[] = [];
  if (!trimmed && typeof saved === "string" && saved.length > 0) {
    warnings.push(`${field.label} was reset to the saved value because it was empty.`);
  }
  if (trimmed.length > field.max) {
    warnings.push(`${field.label} was shortened to ${field.max} characters.`);
  }
  return warnings;
}

function inputHasKey(input: SiteCustomizationInput, key: keyof SiteCustomizationValues) {
  if (key === "contextMenuItems") return Object.prototype.hasOwnProperty.call(input, "contextMenu");
  return Object.prototype.hasOwnProperty.call(input, key);
}

export function normalizeSiteCustomizationSection(
  section: SiteCustomizationSection,
  input: SiteCustomizationInput,
  fallback: SiteCustomizationValues
): { values: Partial<SiteCustomizationValues>; warnings: string[] } {
  const normalized = normalizeSiteCustomization(input, fallback);
  const values: Partial<SiteCustomizationValues> = {};
  const warnings: string[] = [];

  for (const key of SECTION_VALUE_KEYS[section]) {
    if (!inputHasKey(input, key)) continue;
    (values as Record<string, unknown>)[key] = normalized[key];
    warnings.push(...listWarnings(key, input, normalized, fallback));
    warnings.push(...urlWarnings(key, input));
    warnings.push(...stringWarnings(key, input, fallback));
  }

  return { values, warnings };
}
