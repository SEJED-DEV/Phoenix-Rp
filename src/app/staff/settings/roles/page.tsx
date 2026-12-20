import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DiscordSettingsManager } from "@/components/DiscordSettingsManager";
import { RolesManager } from "@/components/RolesManager";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { fetchDiscordRoles, fetchDiscordStatus } from "@/lib/discord-roles";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { listStaffRoles, withDefaultRoles } from "@/lib/staff/roles";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function StaffRolesSettingsPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const canManage = !!access?.permissions.includes(PERMISSIONS.ROLES_MANAGE);
  if (!session || !canManage || !isOwner(session.userId)) notFound();

  const db = createAdminClient();
  const [discordStatus, discordRolesResult] = await Promise.all([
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
              <p className="eyebrow">
                <Link href="/staff/settings" style={{ color: "inherit", textDecoration: "none" }}>
                  Staff / Settings
                </Link>
              </p>
              <h1 className="page-title">Roles & <span className="text-accent">Discord</span></h1>
              <p className="page-lead">Manage staff roles, permissions, and Discord role imports. Bot credentials are never shown.</p>
            </div>
          </section>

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
