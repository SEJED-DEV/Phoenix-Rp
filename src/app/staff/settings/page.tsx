import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DiscordSettingsManager } from "@/components/DiscordSettingsManager";
import { RolesManager } from "@/components/RolesManager";
import { SiteCustomiseManager } from "@/components/SiteCustomiseManager";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { fetchDiscordRoles, fetchDiscordStatus } from "@/lib/discord-roles";
import { getSiteConfig } from "@/lib/site";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { listStaffRoles, withDefaultRoles } from "@/lib/staff/roles";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function StaffSettingsPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const canManage = !!access?.permissions.includes(PERMISSIONS.ROLES_MANAGE);
  if (!session || !canManage || !isOwner(session.userId)) notFound();

  const db = createAdminClient();
  const [site, discordStatus, discordRolesResult] = await Promise.all([
    getSiteConfig(),
    fetchDiscordStatus(),
    fetchDiscordRoles(),
  ]);
  const roles = withDefaultRoles(db ? await listStaffRoles(db) : []);

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="cc-hero">
            <div>
              <p className="eyebrow"><Link href="/staff" style={{ color: "inherit", textDecoration: "none" }}>Staff / Control Center</Link></p>
              <h1 className="page-title">Owner <span className="text-accent">settings</span></h1>
              <p className="page-lead">Manage roles, Discord connection, and site customisation. This area is only available to the locked owner account.</p>
            </div>
          </section>

          {!db ? (
            <section className="card cc-panel"><p className="panel-muted">Database is not configured.</p></section>
          ) : null}

          <section className="card cc-panel">
            <p className="section-kicker">Site Customise</p>
            <h2 className="card-title" style={{ marginTop: 8 }}>Site settings</h2>
            <p className="panel-muted" style={{ marginTop: 8 }}>
              Edit the coming-back-soon screen, taskbar links, and custom context menu.
            </p>
          </section>

          <SiteCustomiseManager site={site} />
          <DiscordSettingsManager status={discordStatus} />

          {discordRolesResult.error && !discordRolesResult.roles.length ? (
            <section className="card cc-panel">
              <p className="panel-muted">Discord roles could not be loaded. The bot connection still works for status checks.</p>
            </section>
          ) : null}

          <RolesManager initialRoles={roles} discordRoles={discordRolesResult.roles} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
