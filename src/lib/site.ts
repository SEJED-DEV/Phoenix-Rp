import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  DEFAULT_SITE_CONFIG,
  DEFAULT_UI_LABELS,
  type SiteConfig,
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
    // Site settings are request-time data; keep Supabase fetches out of prerender work.
    await connection();
    const supabase = createAdminClient();
    if (!supabase) return DEFAULT_SITE_CONFIG;
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", true)
      .maybeSingle();
    if (error || !data) {
      console.error("[Phoenix RP] Could not read site_settings from the authoritative store.", error);
      return DEFAULT_SITE_CONFIG;
    }
    const row = data as Record<string, unknown>;
    const customization = normalizeSiteCustomization(
      {
        maintenanceEnabled: row.maintenance_enabled,
        maintenanceTitle: row.maintenance_title,
        maintenanceMessage: row.maintenance_message,
        maintenanceEta: row.maintenance_eta,
        navLinks: row.nav_links,
        contextMenu: row.context_menu,
        heroLineOne: row.hero_line_one,
        heroLineTwo: row.hero_line_two,
        heroLead: row.hero_lead,
        aboutKicker: row.about_kicker,
        aboutTitle: row.about_title,
        aboutLead: row.about_lead,
        aboutText: row.about_text,
        cityKicker: row.city_kicker,
        cityTitle: row.city_title,
        citySubtitle: row.city_subtitle,
        paths: row.paths,
        stepsKicker: row.steps_kicker,
        stepsTitle: row.steps_title,
        stepsSubtitle: row.steps_subtitle,
        steps: row.steps,
        joinKicker: row.join_kicker,
        joinTitle: row.join_title,
        joinText: row.join_text,
        ctaDiscordLabel: row.cta_discord_label,
        ctaConnectLabel: row.cta_connect_label,
        directConnectLabel: row.direct_connect_label,
        factStatusLabel: row.fact_status_label,
        factHostLabel: row.fact_host_label,
        tourKicker: row.tour_kicker,
        tourTitle: row.tour_title,
        tourSubtitle: row.tour_subtitle,
        tourItems: row.tour_items,
      },
      DEFAULT_SITE_CONFIG
    );
    return {
      ...customization,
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
      botTitle: pickString(row.bot_title, DEFAULT_SITE_CONFIG.botTitle),
      botDescription: pickString(row.bot_description, DEFAULT_SITE_CONFIG.botDescription),
      botInviteUrl: pickString(row.bot_invite_url, DEFAULT_SITE_CONFIG.botInviteUrl),
      maintenanceEnabled: resolveMaintenanceEnabled(row.maintenance_enabled),
    };
  } catch (error) {
    console.error("[Phoenix RP] Site configuration loader failed.", error);
    return DEFAULT_SITE_CONFIG;
  }
}
