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
      return { label, href, external: row.external === true };
    })
    .filter((item): item is NavLinkItem => item !== null)
    .slice(0, 8);
  return links.length ? links : fallback;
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
        external: row.external === true,
      };
      if (href) item.href = href;
      if (action) item.action = action;
      return item;
    })
    .filter((item): item is ContextMenuItem => item !== null)
    .slice(0, 10);
  return items.length ? items : fallback;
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
