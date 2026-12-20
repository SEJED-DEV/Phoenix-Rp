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
  const values = normalizeSiteCustomization(body, {
    maintenanceEnabled: DEFAULT_SITE_CONFIG.maintenanceEnabled,
    maintenanceTitle: DEFAULT_SITE_CONFIG.maintenanceTitle,
    maintenanceMessage: DEFAULT_SITE_CONFIG.maintenanceMessage,
    maintenanceEta: DEFAULT_SITE_CONFIG.maintenanceEta,
    navLinks: DEFAULT_SITE_CONFIG.navLinks,
    contextMenuItems: DEFAULT_SITE_CONFIG.contextMenuItems,
    heroLineOne: DEFAULT_SITE_CONFIG.heroLineOne,
    heroLineTwo: DEFAULT_SITE_CONFIG.heroLineTwo,
    heroLead: DEFAULT_SITE_CONFIG.heroLead,
    aboutKicker: DEFAULT_SITE_CONFIG.aboutKicker,
    aboutTitle: DEFAULT_SITE_CONFIG.aboutTitle,
    aboutLead: DEFAULT_SITE_CONFIG.aboutLead,
    aboutText: DEFAULT_SITE_CONFIG.aboutText,
    cityKicker: DEFAULT_SITE_CONFIG.cityKicker,
    cityTitle: DEFAULT_SITE_CONFIG.cityTitle,
    citySubtitle: DEFAULT_SITE_CONFIG.citySubtitle,
    paths: DEFAULT_SITE_CONFIG.paths,
    stepsKicker: DEFAULT_SITE_CONFIG.stepsKicker,
    stepsTitle: DEFAULT_SITE_CONFIG.stepsTitle,
    stepsSubtitle: DEFAULT_SITE_CONFIG.stepsSubtitle,
    steps: DEFAULT_SITE_CONFIG.steps,
    joinKicker: DEFAULT_SITE_CONFIG.joinKicker,
    joinTitle: DEFAULT_SITE_CONFIG.joinTitle,
    joinText: DEFAULT_SITE_CONFIG.joinText,
    ctaDiscordLabel: DEFAULT_SITE_CONFIG.ctaDiscordLabel,
    ctaConnectLabel: DEFAULT_SITE_CONFIG.ctaConnectLabel,
    directConnectLabel: DEFAULT_SITE_CONFIG.directConnectLabel,
    factStatusLabel: DEFAULT_SITE_CONFIG.factStatusLabel,
    factHostLabel: DEFAULT_SITE_CONFIG.factHostLabel,
    tourKicker: DEFAULT_SITE_CONFIG.tourKicker,
    tourTitle: DEFAULT_SITE_CONFIG.tourTitle,
    tourSubtitle: DEFAULT_SITE_CONFIG.tourSubtitle,
    tourItems: DEFAULT_SITE_CONFIG.tourItems,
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
