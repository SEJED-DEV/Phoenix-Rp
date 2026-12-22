import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { DiscordLogsExplorer } from "@/components/DiscordLogsExplorer";

export const metadata = { title: "FiveM Logs" };

const channels = [{"id":"1581385719694491869","name":"anticheat-ban"},{"id":"1581385792591503521","name":"anticheat-warn"},{"id":"1581385819707678801","name":"anticheat-kick"},{"id":"1581385880021766175","name":"anticheat-aimbot"},{"id":"1583410963468656790","name":"anticheat-silentaim"}] as const;

export default async function FiveMLogsPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.PANEL_ACCESS)) notFound();
  const userAgent = (await headers()).get("user-agent") ?? "";
  if (/Android|iPhone|iPad|iPod|Mobile|Windows Phone|IEMobile|Opera Mini/i.test(userAgent)) {
    return <main className="staff-page"><div className="container section-stack staff-page-inner"><section className="card cc-panel" style={{ maxWidth: 680, margin: "48px auto", padding: 32, textAlign: "center" }}><p className="section-kicker">Desktop workspace</p><h1 className="page-title">Logs are <span className="text-accent">desktop only</span></h1><p className="page-lead">Open Phoenix RP on a computer to access server logs.</p><Link className="btn btn-primary" href="/staff/logs">Back to Logs</Link></section></div></main>;
  }
  return <main className="staff-page"><div className="container section-stack staff-page-inner">
    <section className="cc-hero"><div><p className="eyebrow"><Link href="/staff/logs">Logs</Link> / FiveM Logs</p><h1 className="page-title">FiveM Logs</h1><p className="page-lead">Browse messages from the configured Discord log channels.</p></div><Link className="btn btn-ghost btn-small" href="/staff/logs">Change source</Link></section>
    <DiscordLogsExplorer source="fivem" channels={[...channels]} />
  </div></main>;
}
