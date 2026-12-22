import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { LogsExplorer } from "@/components/LogsExplorer";
import { categoryForAction, countBy, filterLogRows, type LogRow } from "@/lib/logs";

export const metadata = { title: "Website Logs" };

export default async function WebsiteLogsPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.PANEL_ACCESS)) notFound();

  // Keep the heavy audit-log explorer desktop-only. This is a presentation
  // restriction, not a replacement for the existing server-side permission check.
  const requestHeaders = await headers();
  const userAgent = requestHeaders.get("user-agent") ?? "";
  const isMobileDevice = /Android|iPhone|iPad|iPod|Mobile|Windows Phone|IEMobile|Opera Mini/i.test(userAgent);

  if (isMobileDevice) {
    return (
      <main className="staff-page">
        <div className="container section-stack staff-page-inner">
          <section className="card cc-panel" style={{ maxWidth: 680, margin: "48px auto", padding: 32, textAlign: "center" }}>
            <p className="section-kicker">Desktop workspace</p>
            <h1 className="page-title">Logs are <span className="text-accent">desktop only</span></h1>
            <p className="page-lead" style={{ margin: "14px auto 22px" }}>
              The Activity Logs explorer is currently available on desktop and laptop browsers only.
              Open Phoenix RP on a computer to search, filter, inspect, and export audit records.
            </p>
            <Link className="btn btn-primary" href="/staff">Return to Staff Workspace</Link>
          </section>
        </div>
      </main>
    );
  }

  const db = createAdminClient();
  let rows: LogRow[] = [];
  if (db) {
    const { data } = await db
      .from("audit_logs")
      .select("id,discord_id,username,action,page,user_agent,details,created_at")
      .order("created_at", { ascending: false })
      .limit(2000);
    rows = ((data ?? []) as unknown as LogRow[]).map((row) => ({
      ...row,
      details: row.details && typeof row.details === "object" ? row.details : {},
    }));
  }

  const actions = Array.from(new Set(rows.map((row) => row.action))).sort();
  const categories = Array.from(new Set(rows.map((row) => categoryForAction(row.action)))).sort();
  const counts = { actions: countBy(rows, "action"), categories: countBy(rows, "category") };
  const initialRows = filterLogRows(rows, { q: "", action: "all", category: "all", user: "all", from: "", to: "", sort: "newest" });

  return (
      <main className="staff-page">
        <div className="container section-stack staff-page-inner">
          <section className="cc-hero">
            <div>
              <p className="eyebrow"><Link href="/staff" style={{ color: "inherit", textDecoration: "none" }}>Staff / Control Center</Link></p>
              <h1 className="page-title"><span className="text-accent">Logs</span></h1>
              <p className="page-lead">Website activity records. Search, filter, sort, inspect details, and export.</p>
            </div>
          </section>
          {!db ? (
            <section className="card cc-panel"><p className="panel-muted">Database is not configured.</p></section>
          ) : (
            <LogsExplorer
              initialRows={initialRows}
              initialActions={actions}
              initialCategories={categories}
              initialCounts={counts}
              isOwner={session.userId === "985444871722631199"}
            />
          )}
        </div>
      </main>
    );
}
