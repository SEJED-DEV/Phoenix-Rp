import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_SITE_CONFIG,
  DEFAULT_UI_LABELS,
  type SiteConfig,
  type SiteContentItem,
  type SiteUiLabels,
} from "@/lib/site-config";
import { normalizeSiteCustomization } from "@/lib/site-customization";
import { resolveMaintenanceEnabled } from "@/lib/site-maintenance";

export type { SiteConfig, SiteContentItem, SiteUiLabels } from "@/lib/site-config";
export {
  DEFAULT_SITE_CONFIG,
  formatSiteText,
  validSiteUrl,
} from "@/lib/site-config";

function pickString(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function parseItems(value: unknown, fallback: SiteContentItem[]): SiteContentItem[] {
  if (!Array.isArray(value)) return fallback;
  const items = value
    .map((entry): SiteContentItem | null => {
      if (!entry || typeof entry !== "object") return null;
      const row = entry as Record<string, unknown>;
      const title = pickString(row.title, "");
      const description = pickString(row.description, "");
      return title && description ? { title, description } : null;
    })
    .filter((entry): entry is SiteContentItem => entry !== null);
  return items.length ? items : fallback;
}

function parseStringList(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return fallback;
  const items = value.filter(
    (item): item is string => typeof item === "string" && Boolean(item.trim())
  );
  return items.length ? items : fallback;
}

function parseUiLabels(value: unknown): SiteUiLabels {
  if (!value || typeof value !== "object") return DEFAULT_UI_LABELS;
  const row = value as Record<string, unknown>;
  const labels = { ...DEFAULT_UI_LABELS };
  for (const key of Object.keys(labels) as (keyof SiteUiLabels)[]) {
    labels[key] = pickString(row[key], labels[key]);
  }
  return labels;
}

export async function getSiteConfig(): Promise<SiteConfig> {
  try {
    const supabase = await createClient();
    if (!supabase) return DEFAULT_SITE_CONFIG;
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", true)
      .maybeSingle();
    if (error || !data) return DEFAULT_SITE_CONFIG;
    const row = data as Record<string, unknown>;
    const customization = normalizeSiteCustomization(
      {
        maintenanceEnabled: row.maintenance_enabled,
        maintenanceTitle: row.maintenance_title,
        maintenanceMessage: row.maintenance_message,
        maintenanceEta: row.maintenance_eta,
        navLinks: row.nav_links,
        contextMenu: row.context_menu,
      },
      DEFAULT_SITE_CONFIG
    );
    return {
      siteName: pickString(row.site_name, DEFAULT_SITE_CONFIG.siteName),
      siteShortName: pickString(row.site_short_name, DEFAULT_SITE_CONFIG.siteShortName),
      siteUrl: pickString(row.site_url, DEFAULT_SITE_CONFIG.siteUrl),
      tagline: pickString(row.tagline, DEFAULT_SITE_CONFIG.tagline),
      metadataTitleSuffix: pickString(
        row.metadata_title_suffix,
        DEFAULT_SITE_CONFIG.metadataTitleSuffix
      ),
      metadataDescriptionPrefix: pickString(
        row.metadata_description_prefix,
        DEFAULT_SITE_CONFIG.metadataDescriptionPrefix
      ),
      metadataKeywords: parseStringList(
        row.metadata_keywords,
        DEFAULT_SITE_CONFIG.metadataKeywords
      ),
      locale: pickString(row.locale, DEFAULT_SITE_CONFIG.locale),
      uiLabels: parseUiLabels(row.ui_labels),
      discordUrl: pickString(row.discord_url, DEFAULT_SITE_CONFIG.discordUrl),
      connectUrl: pickString(row.connect_url, DEFAULT_SITE_CONFIG.connectUrl),
      connectCode: pickString(row.connect_code, DEFAULT_SITE_CONFIG.connectCode),
      loginUrl: pickString(row.login_url, DEFAULT_SITE_CONFIG.loginUrl),
      logoUrl: pickString(row.logo_url, DEFAULT_SITE_CONFIG.logoUrl),
      faviconUrl: pickString(row.favicon_url, DEFAULT_SITE_CONFIG.faviconUrl),
      heroVideoUrl: pickString(row.hero_video_url, DEFAULT_SITE_CONFIG.heroVideoUrl),
      heroPosterUrl: pickString(row.hero_poster_url, DEFAULT_SITE_CONFIG.heroPosterUrl),
      bannerUrl: pickString(row.banner_url, DEFAULT_SITE_CONFIG.bannerUrl),
      serverStatusLabel: pickString(row.server_status_label, DEFAULT_SITE_CONFIG.serverStatusLabel),
      serverHost: pickString(row.server_host, DEFAULT_SITE_CONFIG.serverHost),
      statPlatformLabel: pickString(row.stat_platform_label, pickString(row.stat_platform, DEFAULT_SITE_CONFIG.statPlatformLabel)),
      statPlatformValue: pickString(row.stat_platform_value, pickString(row.stat_platform, DEFAULT_SITE_CONFIG.statPlatformValue)),
      statSlotsLabel: pickString(row.stat_slots_label, DEFAULT_SITE_CONFIG.statSlotsLabel),
      statSlotsValue: pickString(row.stat_slots_value, pickString(row.stat_slots, DEFAULT_SITE_CONFIG.statSlotsValue)),
      statRegionLabel: pickString(row.stat_region_label, DEFAULT_SITE_CONFIG.statRegionLabel),
      statRegionValue: pickString(row.stat_region_value, pickString(row.stat_region, DEFAULT_SITE_CONFIG.statRegionValue)),
      statFrameworkLabel: pickString(row.stat_framework_label, DEFAULT_SITE_CONFIG.statFrameworkLabel),
      statFrameworkValue: pickString(row.stat_framework_value, pickString(row.stat_framework, DEFAULT_SITE_CONFIG.statFrameworkValue)),
      footerYear: pickString(row.footer_year, DEFAULT_SITE_CONFIG.footerYear),
      heroLineOne: pickString(row.hero_line_one, DEFAULT_SITE_CONFIG.heroLineOne),
      heroLineTwo: pickString(row.hero_line_two, DEFAULT_SITE_CONFIG.heroLineTwo),
      heroLead: pickString(row.hero_lead, DEFAULT_SITE_CONFIG.heroLead),
      aboutKicker: pickString(row.about_kicker, DEFAULT_SITE_CONFIG.aboutKicker),
      aboutTitle: pickString(row.about_title, DEFAULT_SITE_CONFIG.aboutTitle),
      aboutLead: pickString(row.about_lead, DEFAULT_SITE_CONFIG.aboutLead),
      aboutText: pickString(row.about_text, DEFAULT_SITE_CONFIG.aboutText),
      cityKicker: pickString(row.city_kicker, DEFAULT_SITE_CONFIG.cityKicker),
      cityTitle: pickString(row.city_title, DEFAULT_SITE_CONFIG.cityTitle),
      citySubtitle: pickString(row.city_subtitle, DEFAULT_SITE_CONFIG.citySubtitle),
      paths: parseItems(row.paths, DEFAULT_SITE_CONFIG.paths),
      stepsKicker: pickString(row.steps_kicker, DEFAULT_SITE_CONFIG.stepsKicker),
      stepsTitle: pickString(row.steps_title, DEFAULT_SITE_CONFIG.stepsTitle),
      stepsSubtitle: pickString(row.steps_subtitle, DEFAULT_SITE_CONFIG.stepsSubtitle),
      steps: parseItems(row.steps, DEFAULT_SITE_CONFIG.steps),
      joinKicker: pickString(row.join_kicker, DEFAULT_SITE_CONFIG.joinKicker),
      joinTitle: pickString(row.join_title, DEFAULT_SITE_CONFIG.joinTitle),
      joinText: pickString(row.join_text, DEFAULT_SITE_CONFIG.joinText),
      ctaDiscordLabel: pickString(row.cta_discord_label, DEFAULT_SITE_CONFIG.ctaDiscordLabel),
      ctaConnectLabel: pickString(row.cta_connect_label, DEFAULT_SITE_CONFIG.ctaConnectLabel),
      directConnectLabel: pickString(row.direct_connect_label, DEFAULT_SITE_CONFIG.directConnectLabel),
      factStatusLabel: pickString(row.fact_status_label, DEFAULT_SITE_CONFIG.factStatusLabel),
      factHostLabel: pickString(row.fact_host_label, DEFAULT_SITE_CONFIG.factHostLabel),
      botTitle: pickString(row.bot_title, DEFAULT_SITE_CONFIG.botTitle),
      botDescription: pickString(row.bot_description, DEFAULT_SITE_CONFIG.botDescription),
      botInviteUrl: pickString(row.bot_invite_url, DEFAULT_SITE_CONFIG.botInviteUrl),
      tourKicker: pickString(row.tour_kicker, DEFAULT_SITE_CONFIG.tourKicker),
      tourTitle: pickString(row.tour_title, DEFAULT_SITE_CONFIG.tourTitle),
      tourSubtitle: pickString(row.tour_subtitle, DEFAULT_SITE_CONFIG.tourSubtitle),
      tourItems: parseItems(row.tour_items, DEFAULT_SITE_CONFIG.tourItems),
      ...customization,
      maintenanceEnabled: resolveMaintenanceEnabled(row.maintenance_enabled),
    };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}
