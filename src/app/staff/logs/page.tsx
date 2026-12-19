import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { LogsExplorer } from "@/components/LogsExplorer";
import { categoryForAction, countBy, filterLogRows, type LogRow } from "@/lib/logs";

export default async function StaffLogsPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.PANEL_ACCESS)) notFound();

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
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="container section-stack">
          <section className="cc-hero">
            <div>
              <p className="eyebrow"><Link href="/staff" style={{ color: "inherit", textDecoration: "none" }}>Staff / Control Center</Link></p>
              <h1 className="page-title">Activity <span className="text-accent">logs</span></h1>
              <p className="page-lead">Every recorded action in one place. Search, filter, sort, inspect details, and export.</p>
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
      <SiteFooter />
    </>
  );
}
