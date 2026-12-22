import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { logEvent } from "@/lib/audit";
import {
  SECTION_DB_COLUMNS,
  SECTION_VALUE_KEYS,
  SITE_CUSTOMIZATION_SECTIONS,
  normalizeSiteCustomizationSection,
  type SiteCustomizationSection,
  type SiteCustomizationValues,
} from "@/lib/site-customization";
import { DEFAULT_SITE_CONFIG } from "@/lib/site-config";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";

type Row = Record<string, unknown>;
function isSection(value: unknown): value is SiteCustomizationSection {
  return typeof value === "string" && (SITE_CUSTOMIZATION_SECTIONS as readonly string[]).includes(value);
}
function pickString(value: unknown, fb: string) { return typeof value === "string" && value.trim() ? value : fb; }
function pickBool(value: unknown, fb: boolean) { return typeof value === "boolean" ? value : fb; }

export async function PATCH(request: Request) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !isOwner(session.userId) || !access?.permissions.includes(PERMISSIONS.SETTINGS_MANAGE)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as unknown;
  if (!body || typeof body !== "object" || Array.isArray(body) || !isSection((body as Row).section)) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const input = body as Row;
  const section = input.section as SiteCustomizationSection;

  const { data: current, error: readError } = await db
    .from("site_settings")
    .select("maintenance_enabled,maintenance_title,maintenance_message,maintenance_eta,site_url,discord_url,connect_url,login_url,bot_invite_url,nav_links,context_menu,hero_line_one,hero_line_two,hero_lead,about_kicker,about_title,about_lead,about_text,city_kicker,city_title,city_subtitle,paths,steps_kicker,steps_title,steps_subtitle,steps,join_kicker,join_title,join_text,cta_discord_label,cta_connect_label,direct_connect_label,fact_status_label,fact_host_label,tour_kicker,tour_title,tour_subtitle,tour_items")
    .eq("id", true)
    .maybeSingle();
  if (readError) return NextResponse.json({ error: "site_settings_read_failed" }, { status: 400 });

  const row = (current ?? {}) as Row;
  const fallback: SiteCustomizationValues = {
    maintenanceEnabled: pickBool(row.maintenance_enabled, DEFAULT_SITE_CONFIG.maintenanceEnabled),
    maintenanceTitle: pickString(row.maintenance_title, DEFAULT_SITE_CONFIG.maintenanceTitle),
    maintenanceMessage: pickString(row.maintenance_message, DEFAULT_SITE_CONFIG.maintenanceMessage),
    maintenanceEta: pickString(row.maintenance_eta, DEFAULT_SITE_CONFIG.maintenanceEta),
    siteUrl: pickString(row.site_url, DEFAULT_SITE_CONFIG.siteUrl),
    discordUrl: pickString(row.discord_url, DEFAULT_SITE_CONFIG.discordUrl),
    connectUrl: pickString(row.connect_url, DEFAULT_SITE_CONFIG.connectUrl),
    loginUrl: pickString(row.login_url, DEFAULT_SITE_CONFIG.loginUrl),
    botInviteUrl: typeof row.bot_invite_url === "string" ? row.bot_invite_url : DEFAULT_SITE_CONFIG.botInviteUrl,
    navLinks: Array.isArray(row.nav_links) ? (row.nav_links as SiteCustomizationValues["navLinks"]) : DEFAULT_SITE_CONFIG.navLinks,
    contextMenuItems: Array.isArray(row.context_menu) ? (row.context_menu as SiteCustomizationValues["contextMenuItems"]) : DEFAULT_SITE_CONFIG.contextMenuItems,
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
    paths: Array.isArray(row.paths) ? (row.paths as SiteCustomizationValues["paths"]) : DEFAULT_SITE_CONFIG.paths,
    stepsKicker: pickString(row.steps_kicker, DEFAULT_SITE_CONFIG.stepsKicker),
    stepsTitle: pickString(row.steps_title, DEFAULT_SITE_CONFIG.stepsTitle),
    stepsSubtitle: pickString(row.steps_subtitle, DEFAULT_SITE_CONFIG.stepsSubtitle),
    steps: Array.isArray(row.steps) ? (row.steps as SiteCustomizationValues["steps"]) : DEFAULT_SITE_CONFIG.steps,
    joinKicker: pickString(row.join_kicker, DEFAULT_SITE_CONFIG.joinKicker),
    joinTitle: pickString(row.join_title, DEFAULT_SITE_CONFIG.joinTitle),
    joinText: pickString(row.join_text, DEFAULT_SITE_CONFIG.joinText),
    ctaDiscordLabel: pickString(row.cta_discord_label, DEFAULT_SITE_CONFIG.ctaDiscordLabel),
    ctaConnectLabel: pickString(row.cta_connect_label, DEFAULT_SITE_CONFIG.ctaConnectLabel),
    directConnectLabel: pickString(row.direct_connect_label, DEFAULT_SITE_CONFIG.directConnectLabel),
    factStatusLabel: pickString(row.fact_status_label, DEFAULT_SITE_CONFIG.factStatusLabel),
    factHostLabel: pickString(row.fact_host_label, DEFAULT_SITE_CONFIG.factHostLabel),
    tourKicker: pickString(row.tour_kicker, DEFAULT_SITE_CONFIG.tourKicker),
    tourTitle: pickString(row.tour_title, DEFAULT_SITE_CONFIG.tourTitle),
    tourSubtitle: pickString(row.tour_subtitle, DEFAULT_SITE_CONFIG.tourSubtitle),
    tourItems: Array.isArray(row.tour_items) ? (row.tour_items as SiteCustomizationValues["tourItems"]) : DEFAULT_SITE_CONFIG.tourItems,
  };

  const { values, warnings } = normalizeSiteCustomizationSection(section, input, fallback);
  const patch: Record<string, unknown> = {};
  for (const key of SECTION_VALUE_KEYS[section]) {
    if (Object.prototype.hasOwnProperty.call(values, key)) {
      const column = SECTION_DB_COLUMNS[section][key as keyof (typeof SECTION_DB_COLUMNS)[typeof section]];
      if (column) patch[column] = values[key as keyof SiteCustomizationValues];
    }
  }

  const { data: saved, error } = await db
    .from("site_settings")
    .upsert({ id: true, ...patch }, { onConflict: "id" })
    .select("*")
    .single();
  if (error || !saved) {
    return NextResponse.json({ error: error?.message || "site_settings_write_failed" }, { status: 400 });
  }

  try {
    await logEvent({
      discordId: session.userId,
      username: session.username,
      action: "staff.site-customization.update",
      details: { section, warningCount: warnings.length },
      page: "/staff/settings",
      userAgent: request.headers.get("user-agent") || "",
    });
  } catch {
    // Auditing must not turn a confirmed settings write into a failed save response.
  }

  revalidatePath("/", "layout");
  revalidatePath("/staff/settings", "page");
  return NextResponse.json({ ok: true, warnings, values, persisted: saved });
}
