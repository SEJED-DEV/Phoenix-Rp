import { NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { access, readFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { getSession } from "@/lib/auth";
import { getUserAccess, isOwner } from "@/lib/staff/access";
import { PERMISSIONS } from "@/lib/staff/constants";
import { getSiteConfig } from "@/lib/site";
import { notifyDeploymentFailure } from "@/lib/update-failure-notifications";

const run = promisify(execFile);
const statusFile = "/var/lib/phoenix-rp-updater/status.json";
let cache: { at: number; value: any } | null = null;

async function git(args: string[]) {
  const { stdout } = await run("git", args, { cwd: process.cwd(), timeout: 20000, maxBuffer: 2 * 1024 * 1024 });
  return stdout.trim();
}
async function inspect(force = false) {
  if (force) cache = null;
  if (cache && Date.now() - cache.at < 45000) return { ...cache.value, job: await readJob() };
  const checkedAt = new Date().toISOString();
  try {
    if (process.platform !== "linux") throw new Error("Automatic updates require the production Linux/systemd host.");
    const [branch,currentSha,remoteSha,dirty,behind,ahead,log,diff,diffSummary] = await Promise.all([
      git(["branch","--show-current"]),git(["rev-parse","HEAD"]),git(["rev-parse","origin/main"]),
      git(["status","--porcelain=v1","--untracked-files=all"]),git(["rev-list","--count","HEAD..origin/main"]),
      git(["rev-list","--count","origin/main..HEAD"]),git(["log","-n","20","--format=%H%x1f%s%x1f%an%x1f%aI","HEAD..origin/main"]),
      git(["diff","--name-status","HEAD..origin/main"]),git(["diff","--shortstat","HEAD..origin/main"])
    ]);
    const allLocalFiles = dirty ? dirty.split("\n").map((line:string)=>line.slice(3).trim()).filter(Boolean) : [];
    const isServerAsset = (file: string) => file.startsWith("bin/") || file.startsWith("media-src/") ||
      ["public/videos/hero.f140.m4a","public/videos/hero.f617.mp4","src/app/favicon.ico"].includes(file);
    const serverAssets = allLocalFiles.filter(isServerAsset);
    const localFiles = allLocalFiles.filter((file:string)=>!isServerAsset(file));
    const commits = log ? log.split("\n").map((line:string)=>{const [sha,subject,author,date]=line.split("\x1f");return {sha,subject,author,date};}).filter((c:any)=>/^[a-f0-9]{40}$/.test(c.sha)) : [];
    const changedFiles = diff ? diff.split("\n").map((line:string)=>{const [status,...parts]=line.split("\t");return {status,path:parts.join("\t")};}).filter((f:any)=>f.path) : [];
    const value = {available:true,supported:true,branch,currentSha,remoteSha,behind:Number(behind)||0,ahead:Number(ahead)||0,localChangesCount:localFiles.length,localFiles,serverAssets,commits,changedFiles,diffSummary,checkedAt,error:null};
    cache={at:Date.now(),value};
    return {...value,job:await readJob()};
  } catch(error) {
    const value={available:false,supported:process.platform==="linux",branch:"",currentSha:"",remoteSha:"",behind:0,ahead:0,localChangesCount:0,localFiles:[],serverAssets:[],commits:[],changedFiles:[],diffSummary:"",checkedAt,error:error instanceof Error?error.message.slice(0,300):"Unable to inspect the production checkout."};
    cache={at:Date.now(),value};
    return {...value,job:await readJob()};
  }
}
async function cacheMaintenanceBranding() {
  try {
    const site = await getSiteConfig();
    await writeFile("/var/lib/phoenix-rp-updater/site-name.txt", site.siteName, { mode: 0o644 });
    const port = process.env.PHOENIX_APP_PORT || "3010";
    const response = await fetch(`http://127.0.0.1:${port}/icon`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const contentType = response.headers.get("content-type") || "";
    if (!response.ok || !contentType.startsWith("image/")) return;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!bytes.length || bytes.length > 5 * 1024 * 1024) return;
    await writeFile("/var/lib/phoenix-rp-updater/site-logo", bytes, { mode: 0o644 });
    await writeFile("/var/lib/phoenix-rp-updater/site-logo.type", contentType, { mode: 0o644 });
  } catch {
    // Keep the last known-good cached logo; the maintenance screen has a fallback.
  }
}
async function readJob() {
  try { const v=JSON.parse(await readFile(statusFile,"utf8")); return typeof v.state==="string"?v:null; } catch { return null; }
}
async function auth(ownerOnly=false) {
  const session=await getSession();
  if(!session)return null;
  const access=await getUserAccess(session.userId);
  if(!access.permissions.includes(PERMISSIONS.PANEL_ACCESS))return null;
  if(ownerOnly&&(!isOwner(session.userId)||!access.permissions.includes(PERMISSIONS.UPDATES_MANAGE)))return null;
  return session;
}
export async function GET(request: Request) {
  const session=await auth();
  if(!session)return NextResponse.json({error:"not_found"},{status:404});
  const forceRefresh = new URL(request.url).searchParams.get("refresh") === "1";
  if (forceRefresh && isOwner(session.userId)) {
    try {
      await git(["fetch","--quiet","origin","+refs/heads/main:refs/remotes/origin/main"]);
      cache = null;
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message.slice(0,300) : "Could not refresh GitHub main." }, { status: 503 });
    }
  }
  const status=await inspect(forceRefresh);
  if (status.job?.state === "failed") await notifyDeploymentFailure(status.job);
  if(!isOwner(session.userId))return NextResponse.json({status:{available:status.available,behind:status.behind,ahead:status.ahead,localChangesCount:status.localChangesCount,serverAssetsCount:status.serverAssets?.length||0,error:status.error}},{headers:{"Cache-Control":"no-store"}});
  return NextResponse.json({status},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(request:Request) {
  let approval: { approved?: boolean; approvedSha?: string } = {};
  try { approval = await request.json(); } catch { /* missing approval is rejected below */ }
  if (approval.approved !== true || !/^[a-f0-9]{40}$/.test(approval.approvedSha || "")) {
    return NextResponse.json({ error: "explicit_owner_approval_required" }, { status: 400 });
  }
  const session=await auth(true);
  if(!session)return NextResponse.json({error:"not_found"},{status:404});
  const origin = request.headers.get("origin");
  if (!origin) return NextResponse.json({ error: "origin_required" }, { status: 403 });
  {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      // Behind Cloudflare/reverse proxies, request.url may contain the internal
      // upstream host. Compare Origin with the externally forwarded Host first.
      const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0].trim();
      const hostHeader = request.headers.get("host")?.split(",")[0].trim();
      const requestHost = new URL(request.url).host;
      // The maintenance proxy is the trusted public ingress and forwards the
      // original Host explicitly. Also allow the configured public app origin
      // for installations whose upstream proxy normalizes Host differently.
      const configuredHost = process.env.NEXT_PUBLIC_SITE_URL
        ? new URL(process.env.NEXT_PUBLIC_SITE_URL).host
        : "";
      const allowedHosts = new Set(
        [forwardedHost, hostHeader, requestHost, configuredHost]
          .filter((value): value is string => Boolean(value))
          .map((value) => value.toLowerCase())
      );
      if (!allowedHosts.has(originHost)) {
        return NextResponse.json({ error: "origin_mismatch" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
    }
  }
  cache = null;
  try {
    await run("flock",["-n","/var/lock/phoenix-rp-update.lock","-c","true"],{timeout:3000});
    await git(["fetch","--quiet","origin","+refs/heads/main:refs/remotes/origin/main"]);
  } catch(error) {
    return NextResponse.json({error:error instanceof Error?error.message.slice(0,300):"Another deployment is already running."},{status:409});
  }
  const status=await inspect(true);
  if(!status.available)return NextResponse.json({error:status.error||"updater_unavailable"},{status:503});
  if(status.branch!=="main")return NextResponse.json({error:"The production checkout must be on main."},{status:409});
  if(status.localChangesCount||status.ahead)return NextResponse.json({error:"Local server changes were detected. Review and publish approved application changes directly to GitHub main, then retry the update."},{status:409});
  if(!status.behind)return NextResponse.json({error:"The application is already up to date."},{status:409});
  if(status.remoteSha !== approval.approvedSha)return NextResponse.json({error:"GitHub main changed after your review. Refresh the Update Center and review the new release before approving."},{status:409});
  if(status.job&&["queued","running"].includes(status.job.state))return NextResponse.json({error:"An update is already running."},{status:409});
  try {
    const script=join(process.cwd(),"scripts","update-production.sh");
    await access(script);
    await mkdir("/var/lib/phoenix-rp-updater",{recursive:true});
    await cacheMaintenanceBranding();
    await run("flock",["-n","/var/lock/phoenix-rp-update.lock","-c","true"],{timeout:3000});
    await writeFile(statusFile,JSON.stringify({state:"queued",stage:"preparing",progress:1,message:"Deployment request accepted. Waiting for the production updater to start.",updatedAt:new Date().toISOString()}));
    await run("systemd-run",["--quiet","--unit=phoenix-rp-update","--collect","--property=Type=oneshot","--property=EnvironmentFile=-/etc/phoenix-rp/update.env","--property=Environment=PHOENIX_APPROVED_SHA="+approval.approvedSha,"--working-directory="+process.cwd(),"/usr/bin/flock","-n","/var/lock/phoenix-rp-update.lock","/usr/bin/env","bash",script],{timeout:12000,maxBuffer:262144});
    cache=null;
    return NextResponse.json({ok:true,message:"Update queued. The application will restart after the build completes."},{status:202});
  } catch(error) {
    return NextResponse.json({error:error instanceof Error?error.message.slice(0,300):"Could not queue the systemd update job."},{status:503});
  }
}
