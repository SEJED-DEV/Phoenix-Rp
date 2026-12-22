import Link from "next/link";
import { readFile } from "node:fs/promises";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { CopyDeploymentLogsButton } from "@/components/CopyDeploymentLogsButton";

export const metadata = { title: "Deployment Logs" };

export default async function DeploymentLogsPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.PANEL_ACCESS) ||
      (!isOwner(session.userId) && !access.permissions.includes(PERMISSIONS.UPDATES_MANAGE))) notFound();

  let log = "No production update log is available on this host yet.";
  let state = "No updater status file is available.";
  try {
    const raw = await readFile("/var/log/phoenix-rp/update.log", "utf8");
    log = raw || "The updater log is empty.";
  } catch {}
  try {
    const raw = await readFile("/var/lib/phoenix-rp-updater/status.json", "utf8");
    const parsed = JSON.parse(raw) as { state?: string; stage?: string; progress?: number; message?: string; updatedAt?: string };
    state = [parsed.state, parsed.stage, typeof parsed.progress === "number" ? parsed.progress + "%" : "", parsed.updatedAt || "", parsed.message || ""].filter(Boolean).join(" · ");
  } catch {}

  return <main className="staff-page"><div className="container section-stack staff-page-inner">
    <section className="cc-hero"><div>
      <p className="eyebrow"><Link href="/staff">Staff</Link> / <Link href="/staff/updates">Deployment Center</Link> / Logs</p>
      <h1 className="page-title">Deployment <span className="text-accent">Logs</span></h1>
      <p className="page-lead">The complete output from the most recent approved production update. Previous run output is replaced when a new update starts. This page is restricted to the owner and staff with update permissions.</p>
    </div></section>
    <section className="card cc-panel"><p className="section-kicker">LAST RECORDED STATE</p><p>{state}</p></section>
    <section className="card cc-panel"><div className="cc-panel-head"><div><p className="section-kicker">PRODUCTION OUTPUT</p><h2 className="card-title">Latest deployment only</h2></div><div className="deployment-log-actions"><CopyDeploymentLogsButton value={log} /><Link className="btn btn-secondary btn-small" href="/staff/updates">Back to Update Center</Link></div></div><pre className="deployment-log-output">{log}</pre></section>
  </div></main>;
}
