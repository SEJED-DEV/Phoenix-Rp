import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { logEvent } from "@/lib/audit";
import { normalizeSiteCustomization } from "@/lib/site-customization";
import { DEFAULT_SITE_CONFIG } from "@/lib/site-config";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(request: Request) {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !isOwner(session.userId) || !access?.permissions.includes(PERMISSIONS.SETTINGS_MANAGE)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const { data: current } = await db
    .from("site_settings")
    .select("maintenance_enabled,maintenance_title,maintenance_message,maintenance_eta,nav_links,context_menu,hero_line_one,hero_line_two,hero_lead,about_kicker,about_title,about_lead,about_text,city_kicker,city_title,city_subtitle,paths,steps_kicker,steps_title,steps_subtitle,steps,join_kicker,join_title,join_text,cta_discord_label,cta_connect_label,direct_connect_label,fact_status_label,fact_host_label,tour_kicker,tour_title,tour_subtitle,tour_items")
    .eq("id", true)
    .maybeSingle();

  const row = (current ?? {}) as Record<string, unknown>;
  const pick = (v: unknown, fb: string) => typeof v === "string" && v.trim() ? v : fb;
  const pickBool = (v: unknown, fb: boolean) => typeof v === "boolean" ? v : fb;
  const values = normalizeSiteCustomization(body, {
    maintenanceEnabled: pickBool(row.maintenance_enabled, DEFAULT_SITE_CONFIG.maintenanceEnabled),
    maintenanceTitle: pick(row.maintenance_title, DEFAULT_SITE_CONFIG.maintenanceTitle),
    maintenanceMessage: pick(row.maintenance_message, DEFAULT_SITE_CONFIG.maintenanceMessage),
    maintenanceEta: pick(row.maintenance_eta, DEFAULT_SITE_CONFIG.maintenanceEta),
    navLinks: Array.isArray(row.nav_links) ? (row.nav_links as unknown as import('@/lib/site-config').NavLinkItem[]) : DEFAULT_SITE_CONFIG.navLinks,
    contextMenuItems: Array.isArray(row.context_menu) ? (row.context_menu as unknown as import('@/lib/site-config').ContextMenuItem[]) : DEFAULT_SITE_CONFIG.contextMenuItems,
    heroLineOne: pick(row.hero_line_one, DEFAULT_SITE_CONFIG.heroLineOne),
    heroLineTwo: pick(row.hero_line_two, DEFAULT_SITE_CONFIG.heroLineTwo),
    heroLead: pick(row.hero_lead, DEFAULT_SITE_CONFIG.heroLead),
    aboutKicker: pick(row.about_kicker, DEFAULT_SITE_CONFIG.aboutKicker),
    aboutTitle: pick(row.about_title, DEFAULT_SITE_CONFIG.aboutTitle),
    aboutLead: pick(row.about_lead, DEFAULT_SITE_CONFIG.aboutLead),
    aboutText: pick(row.about_text, DEFAULT_SITE_CONFIG.aboutText),
    cityKicker: pick(row.city_kicker, DEFAULT_SITE_CONFIG.cityKicker),
    cityTitle: pick(row.city_title, DEFAULT_SITE_CONFIG.cityTitle),
    citySubtitle: pick(row.city_subtitle, DEFAULT_SITE_CONFIG.citySubtitle),
    paths: Array.isArray(row.paths) ? (row.paths as unknown as import('@/lib/site-config').SiteContentItem[]) : DEFAULT_SITE_CONFIG.paths,
    stepsKicker: pick(row.steps_kicker, DEFAULT_SITE_CONFIG.stepsKicker),
    stepsTitle: pick(row.steps_title, DEFAULT_SITE_CONFIG.stepsTitle),
    stepsSubtitle: pick(row.steps_subtitle, DEFAULT_SITE_CONFIG.stepsSubtitle),
    steps: Array.isArray(row.steps) ? (row.steps as unknown as import('@/lib/site-config').SiteContentItem[]) : DEFAULT_SITE_CONFIG.steps,
    joinKicker: pick(row.join_kicker, DEFAULT_SITE_CONFIG.joinKicker),
    joinTitle: pick(row.join_title, DEFAULT_SITE_CONFIG.joinTitle),
    joinText: pick(row.join_text, DEFAULT_SITE_CONFIG.joinText),
    ctaDiscordLabel: pick(row.cta_discord_label, DEFAULT_SITE_CONFIG.ctaDiscordLabel),
    ctaConnectLabel: pick(row.cta_connect_label, DEFAULT_SITE_CONFIG.ctaConnectLabel),
    directConnectLabel: pick(row.direct_connect_label, DEFAULT_SITE_CONFIG.directConnectLabel),
    factStatusLabel: pick(row.fact_status_label, DEFAULT_SITE_CONFIG.factStatusLabel),
    factHostLabel: pick(row.fact_host_label, DEFAULT_SITE_CONFIG.factHostLabel),
    tourKicker: pick(row.tour_kicker, DEFAULT_SITE_CONFIG.tourKicker),
    tourTitle: pick(row.tour_title, DEFAULT_SITE_CONFIG.tourTitle),
    tourSubtitle: pick(row.tour_subtitle, DEFAULT_SITE_CONFIG.tourSubtitle),
    tourItems: Array.isArray(row.tour_items) ? (row.tour_items as unknown as import('@/lib/site-config').SiteContentItem[]) : DEFAULT_SITE_CONFIG.tourItems,
  });

  const { error } = await db
    .from("site_settings")
    .update({
      maintenance_enabled: values.maintenanceEnabled,
      maintenance_title: values.maintenanceTitle,
      maintenance_message: values.maintenanceMessage,
      maintenance_eta: values.maintenanceEta,
      nav_links: values.navLinks,
      context_menu: values.contextMenuItems,
      hero_line_one: values.heroLineOne,
      hero_line_two: values.heroLineTwo,
      hero_lead: values.heroLead,
      about_kicker: values.aboutKicker,
      about_title: values.aboutTitle,
      about_lead: values.aboutLead,
      about_text: values.aboutText,
      city_kicker: values.cityKicker,
      city_title: values.cityTitle,
      city_subtitle: values.citySubtitle,
      paths: values.paths,
      steps_kicker: values.stepsKicker,
      steps_title: values.stepsTitle,
      steps_subtitle: values.stepsSubtitle,
      steps: values.steps,
      join_kicker: values.joinKicker,
      join_title: values.joinTitle,
      join_text: values.joinText,
      cta_discord_label: values.ctaDiscordLabel,
      cta_connect_label: values.ctaConnectLabel,
      direct_connect_label: values.directConnectLabel,
      fact_status_label: values.factStatusLabel,
      fact_host_label: values.factHostLabel,
      tour_kicker: values.tourKicker,
      tour_title: values.tourTitle,
      tour_subtitle: values.tourSubtitle,
      tour_items: values.tourItems,
    })
    .eq("id", true);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await logEvent({
    discordId: session.userId,
    username: session.username,
    action: "staff.site-customization.update",
    details: { maintenanceEnabled: values.maintenanceEnabled },
    page: "/staff/settings",
    userAgent: request.headers.get("user-agent") || "",
  });

  return NextResponse.json({ ok: true });
}
