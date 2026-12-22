import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";

export const metadata = { title: "Logs" };

type Props = { searchParams: Promise<{ user?: string }> };\n\nexport default async function StaffLogsPage({ searchParams }: Props) {
  const query = await searchParams;\n  const userQuery = typeof query.user === "string" && /^\\d{15,22}$/.test(query.user) ? `?user=${encodeURIComponent(query.user)}` : "";\n  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.PANEL_ACCESS)) notFound();

  const requestHeaders = await headers();
  const userAgent = requestHeaders.get("user-agent") ?? "";
  const isMobileDevice = /Android|iPhone|iPad|iPod|Mobile|Windows Phone|IEMobile|Opera Mini/i.test(userAgent);

  if (isMobileDevice) {
    return <main className="staff-page"><div className="container section-stack staff-page-inner">
      <section className="card cc-panel" style={{ maxWidth: 680, margin: "48px auto", padding: 32, textAlign: "center" }}>
        <p className="section-kicker">Desktop workspace</p>
        <h1 className="page-title">Logs are <span className="text-accent">desktop only</span></h1>
        <p className="page-lead" style={{ margin: "14px auto 22px" }}>Open Phoenix RP on a computer to access Discord, FiveM, and website logs.</p>
        <Link className="btn btn-primary" href="/staff">Return to Staff Workspace</Link>
      </section>
    </div></main>;
  }

  return <main className="staff-page"><div className="container section-stack staff-page-inner">
    <section className="cc-hero"><div>
      <p className="eyebrow"><Link href="/staff" style={{ color: "inherit", textDecoration: "none" }}>Staff / Control Center</Link></p>
      <h1 className="page-title"><span className="text-accent">Logs</span></h1>
      <p className="page-lead">Choose a log source to continue. You will make this choice each time you open Logs.</p>
    </div></section>
    <section className="logs-source-grid" aria-label="Choose log source">
      <Link href="/staff/logs/discord" className="card cc-panel logs-source-card">
        <p className="section-kicker">Community activity</p><h2 className="card-title">Discord Logs</h2>
        <p className="panel-muted">Messages and moderation events collected by the Discord logging channels.</p>
        <span className="btn btn-secondary">Open Discord Logs</span>
      </Link>
      <Link href="/staff/logs/fivem" className="card cc-panel logs-source-card">
        <p className="section-kicker">Game server</p><h2 className="card-title">FiveM Logs</h2>
        <p className="panel-muted">Anti-cheat bans, warnings, kicks, aimbot, and silent-aim events.</p>
        <span className="btn btn-secondary">Open FiveM Logs</span>
      </Link>
      <Link href={"/staff/logs/website" + userQuery} className="card cc-panel logs-source-card">
        <p className="section-kicker">Website activity</p><h2 className="card-title">Website Logs</h2>
        <p className="panel-muted">Staff actions and recorded website audit events, with search and export tools.</p>
        <span className="btn btn-secondary">Open Website Logs</span>
      </Link>
    </section>
  </div></main>;
}
