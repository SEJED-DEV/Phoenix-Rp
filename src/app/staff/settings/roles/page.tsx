import Link from "next/link";
import { SettingsNavigation } from "@/components/SettingsNavigation";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DiscordSettingsManager } from "@/components/DiscordSettingsManager";
import { RolesManager } from "@/components/RolesManager";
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
      <main className="staff-page">
        <div className="container section-stack staff-page-inner">
          <SettingsNavigation />
          <section className="cc-hero">
            <div>
              <p className="eyebrow">
                <Link href="/staff/settings" style={{ color: "inherit", textDecoration: "none" }}>
                  Staff Control Center / Settings
                </Link>
              </p>
              <h1 className="page-title">Roles & <span className="text-accent">Discord</span></h1>
              <p className="page-lead">Control role identity, access permissions, active status, and Discord role imports. Disabled roles keep their assignments but stop granting permissions.</p>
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
    );
}
