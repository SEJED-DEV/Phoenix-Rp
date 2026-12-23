import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { ALL_PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { RateLimitExplorer } from "@/components/RateLimitExplorer";
import "../errors/errors.css";

export const metadata = { title: "Rate Limit Center" };

export default async function StaffRateLimitsPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  const allowed = !!session && ALL_PERMISSIONS.every((permission) => access?.permissions.includes(permission));
  if (!allowed) notFound();

  const db = createAdminClient();
  if (!db) {
    return <main className="staff-page"><div className="container section-stack staff-page-inner"><section className="card cc-panel"><h1>Rate Limit Center</h1><p className="panel-muted">The rate-limit event database is not configured.</p></section></div></main>;
  }

  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await db.from("rate_limit_events")
    .select("id,source,route,actor_discord_id,actor_username,identity_kind,window_started_at,window_seconds,request_limit,blocked_count,blocked_at,environment")
    .gte("blocked_at", since)
    .order("blocked_at", { ascending: false })
    .limit(500);

  return (
    <main className="staff-page">
      <div className="container section-stack staff-page-inner">
        <section className="cc-hero"><div>
          <p className="eyebrow">Staff / Owner diagnostics</p>
          <h1 className="page-title">Rate Limit <span className="text-accent">Center</span></h1>
          <p className="page-lead">Recorded application-side request throttling, grouped by endpoint and identity type.</p>
        </div></section>
        {error ? <section className="card cc-panel"><p className="panel-muted">Rate-limit events could not be loaded. Apply the rate-limit event migration and check service-role access.</p></section> : <RateLimitExplorer initialEvents={(data ?? []) as never[]} />}
      </div>
    </main>
  );
}
