import type { ContextMenuItem, NavLinkItem, SiteConfig } from "@/lib/site-config";

export type SiteCustomizationValues = Pick<
  SiteConfig,
  | "maintenanceEnabled"
  | "maintenanceTitle"
  | "maintenanceMessage"
  | "maintenanceEta"
  | "navLinks"
  | "contextMenuItems"
>;

type SiteCustomizationInput = {
  maintenanceEnabled?: unknown;
  maintenanceTitle?: unknown;
  maintenanceMessage?: unknown;
  maintenanceEta?: unknown;
  navLinks?: unknown;
  contextMenu?: unknown;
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
  };
}
