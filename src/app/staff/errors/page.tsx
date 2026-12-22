import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { ALL_PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { ErrorsExplorer } from "@/components/ErrorsExplorer";
import "./errors.css";

export const metadata = { title: "Errors & Incidents" };

export default async function StaffErrorsPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const hasFullPermissions = !!session && ALL_PERMISSIONS.every((permission) => access?.permissions.includes(permission));
  if (!hasFullPermissions) notFound();

  const db = createAdminClient();
  if (!db) {
    return <main className="staff-page"><div className="container section-stack staff-page-inner"><section className="card cc-panel"><h1>Errors & incidents</h1><p className="panel-muted">The incident database is not configured.</p></section></div></main>;
  }

  const { data, error } = await db.from("error_incidents")
    .select("id,source,severity,message,stack,route,actor_discord_id,actor_username,user_agent,environment,metadata,occurrences,first_seen_at,last_seen_at,created_at,resolved_at")
    .order("last_seen_at", { ascending: false })
    .limit(200);

  return (
    <main className="staff-page">
      <div className="container section-stack staff-page-inner">
        <section className="cc-hero">
          <div>
            <p className="eyebrow">Staff / Owner diagnostics</p>
            <h1 className="page-title">Errors <span className="text-accent">& incidents</span></h1>
            <p className="page-lead">Automatically captured website failures, with a one-minute activity trail for investigation.</p>
          </div>
        </section>
        {error ? <section className="card cc-panel"><p className="panel-muted">The incident list could not be loaded. Check the database migration and service-role access.</p></section> : <ErrorsExplorer initialIncidents={(data ?? []) as never[]} />}
      </div>
    </main>
  );
}
