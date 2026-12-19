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
