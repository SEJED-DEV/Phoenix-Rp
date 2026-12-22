import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getSession } from "@/lib/auth";
import { getUserAccess } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { DiscordLogsExplorer } from "@/components/DiscordLogsExplorer";

export const metadata = { title: "Discord Logs" };

const channels = [{"id":"1537457796755493065","name":"all-logs"},{"id":"1537457797728444537","name":"message-logs"},{"id":"1537457798919626752","name":"channel-logs"},{"id":"1537457800148553758","name":"guild-logs"},{"id":"1537457801344057480","name":"role-logs"},{"id":"1537457803143417948","name":"voice-logs"},{"id":"1537457805517398016","name":"member-logs"}] as const;

export default async function DiscordLogsPage() {
  const session = await getSession();
  const access = session ? await getUserAccess(session.userId) : null;
  if (!session || !access?.permissions.includes(PERMISSIONS.PANEL_ACCESS)) notFound();
  const userAgent = (await headers()).get("user-agent") ?? "";
  if (/Android|iPhone|iPad|iPod|Mobile|Windows Phone|IEMobile|Opera Mini/i.test(userAgent)) {
    return <main className="staff-page"><div className="container section-stack staff-page-inner"><section className="card cc-panel" style={{ maxWidth: 680, margin: "48px auto", padding: 32, textAlign: "center" }}><p className="section-kicker">Desktop workspace</p><h1 className="page-title">Logs are <span className="text-accent">desktop only</span></h1><p className="page-lead">Open Phoenix RP on a computer to access server logs.</p><Link className="btn btn-primary" href="/staff/logs">Back to Logs</Link></section></div></main>;
  }
  return <main className="staff-page"><div className="container section-stack staff-page-inner">
    <section className="cc-hero"><div><p className="eyebrow"><Link href="/staff/logs">Logs</Link> / Discord Logs</p><h1 className="page-title">Discord Logs</h1><p className="page-lead">Browse messages from the configured Discord log channels.</p></div><Link className="btn btn-ghost btn-small" href="/staff/logs">Change source</Link></section>
    <DiscordLogsExplorer source="discord" channels={[...channels]} />
  </div></main>;
}
