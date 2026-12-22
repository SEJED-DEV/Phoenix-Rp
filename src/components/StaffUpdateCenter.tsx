"use client";

import { useCallback, useEffect, useState } from "react";

type Status = {
  available: boolean;
  supported: boolean;
  branch: string;
  currentSha: string;
  remoteSha: string;
  behind: number;
  ahead: number;
  localChangesCount: number;
  localFiles: string[];
  serverAssets?: string[];
  commits: { sha: string; subject: string; author: string; date: string }[];
  changedFiles: { status: string; path: string }[];
  diffSummary: string;
  checkedAt: string;
  error: string | null;
  job: { state: string; message: string; updatedAt: string } | null;
};

export function StaffUpdateCenter() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");
  const [approving, setApproving] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/staff/updates?refresh=1", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok || !payload.status) throw new Error(payload.error || "Could not inspect the application.");
      setStatus(payload.status);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not inspect the application.");
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (!status?.job || !["queued", "running"].includes(status.job.state)) return;
    const timer = window.setInterval(() => void refresh(), 5000);
    return () => window.clearInterval(timer);
  }, [status?.job, refresh]);

  async function approveDeployment() {
    if (!status || approving || status.behind < 1) return;
    const confirmed = window.confirm(
      `Approve deployment of ${status.behind} commit(s) to production? The site will enter maintenance mode and briefly restart. This action can cause visitor downtime.`
    );
    if (!confirmed) return;
    setApproving(true);
    setError("");
    try {
      const response = await fetch("/api/staff/updates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: true, approvedSha: status.remoteSha }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "The deployment could not be approved.");
      // Approval is accepted and the updater is queued: move the owner to the
      // independent deployment-status page so progress remains visible during restart.
      window.location.assign("/staff/updates?deployment=queued");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The deployment could not be approved.");
    } finally {
      setApproving(false);
    }
  }

  if (!status) return <main className="staff-update-page"><p>Checking the production application…</p>{error ? <div className="staff-update-error" role="alert">{error}</div> : null}<button type="button" className="staff-update-refresh-button" onClick={() => void refresh()}>Retry production check</button></main>;

  const localWork = status.localChangesCount > 0 || status.ahead > 0;
  const running = !!status.job && ["queued", "running"].includes(status.job.state);
  const recentlySucceeded = status.job?.state === "success" && Date.now() - new Date(status.job.updatedAt).getTime() < 10 * 60 * 1000;
  const canApprove = status.available && status.branch === "main" && status.behind > 0 && !localWork && !running;
  const approvalBlockReason = !status.available
    ? status.error || "The production checkout could not be inspected."
    : status.branch !== "main"
      ? "Approval is unavailable because the production checkout is not on main."
      : localWork
        ? "Approval is blocked until unpublished production code changes are reviewed."
        : running
          ? "A deployment is already running."
          : status.behind < 1
            ? "There are no incoming commits to approve."
            : "";

  return (
    <main className="staff-update-page">
      <header className="staff-update-header">
        <div>
          <p className="staff-update-kicker"><a href="/staff">STAFF CENTER</a> / OWNER OPERATIONS</p>
          <h1>Application <span>Update Center</span></h1>
          <p>Review incoming releases and approve each production deployment. Nothing is deployed automatically.</p>
        </div>
        <b>OWNER ONLY</b>
      </header>

      {status.error ? <div className="staff-update-error"><strong>Repository check unavailable</strong><p>{status.error}</p></div> : null}
      {error ? <div className="staff-update-error" role="alert">{error}</div> : null}
      {running ? <div className="staff-update-progress"><strong>Approved deployment in progress</strong><p>{status.job?.message || "Preparing the production update…"}</p><a href="/staff/updates/logs">Follow deployment progress ↗</a></div> : null}
      {recentlySucceeded ? <div className="staff-update-success">The approved update completed and passed its health check.</div> : null}
      {status.job?.state === "failed" || status.job?.state === "blocked" ? <div className="staff-update-error"><strong>Last deployment did not complete</strong><p>{status.job.message}</p><a href="/deployment-status/">View deployment details ↗</a></div> : null}

      <section className="staff-update-panel">
        <div className="staff-update-panel-head"><div><small>OWNER-APPROVED DEPLOYMENTS</small><h2>Production deployment control</h2></div><b>MANUAL APPROVAL</b></div>
        <p className="staff-update-muted">GitHub releases are checked and presented here for review. A push to main never restarts the live application. Only the owner can approve a deployment, and approval is required every time.</p>
        <p className="staff-update-muted">After approval, Phoenix RP enters its maintenance screen, applies pending migrations, builds the release, restarts the app, and checks its health. Visitors can follow progress on the deployment-status page. Failed builds or health checks trigger the guarded rollback process.</p>
        {status.behind > 0 ? <p><strong>{status.behind} commit(s) are waiting for owner review.</strong></p> : <p className="staff-update-muted">No new GitHub commits are waiting to be deployed.</p>}
        <div className="staff-update-approval-actions">
          <button type="button" className="staff-update-approve-button" onClick={() => void approveDeployment()} disabled={!canApprove || approving}>
            {approving ? "Submitting approval…" : running ? "Deployment in progress" : status.behind > 0 ? "Approve & Deploy to Production" : "Production is up to date"}
          </button>
          <span className="staff-update-approval-state">{canApprove ? "Owner approval required" : running ? "Deployment already running" : "Approval unavailable"}</span>
        </div>
        {approvalBlockReason ? <p className="staff-update-approval-reason" role="status">{approvalBlockReason}</p> : null}
        {status.behind > 0 && !localWork ? <p className="staff-update-warning">Approving will briefly interrupt normal visitor access while the production application is updated. You will be asked to confirm before anything starts.</p> : null}
        <p className="staff-update-muted">No approval means no deployment. Checking for releases does not change the live application.</p>
      </section>

      <section className="staff-update-stats">
        <article><small>LIVE VERSION</small><strong>{status.currentSha.slice(0, 7) || "—"}</strong><span>Current server commit</span></article>
        <article><small>GITHUB MAIN</small><strong>{status.remoteSha.slice(0, 7) || "—"}</strong><span>Latest remote commit</span></article>
        <article><small>WAITING FOR APPROVAL</small><strong>{status.behind}</strong><span>Commits not yet deployed</span></article>
        <article><small>LOCAL CHANGES</small><strong>{status.localChangesCount + status.ahead}</strong><span>Changes requiring review</span></article>
      </section>

      <section className="staff-update-panel">
        <div className="staff-update-panel-head"><div><small>DEPLOYMENT STATUS</small><h2>Production checkout</h2></div><button type="button" onClick={() => void refresh()}>Check GitHub again</button></div>
        <div className="staff-update-facts"><span>Branch <b>{status.branch || "Unknown"}</b></span><span>Incoming <b>{status.behind}</b></span><span>Local-only commits <b>{status.ahead}</b></span><span>Unpublished changes <b>{status.localChangesCount}</b></span><span>Checked <b>{new Date(status.checkedAt).toLocaleString()}</b></span></div>
        {status.diffSummary ? <p className="staff-update-muted">{status.diffSummary}</p> : null}
        {status.serverAssets?.length ? <p className="staff-update-muted">{status.serverAssets.length} production-only asset location(s) are safely preserved and excluded from code-change checks.</p> : null}
      </section>

      {localWork ? <section className="staff-update-warning"><h2>Unpublished code changes need review</h2><p>The production checkout contains {status.localChangesCount} uncommitted code change(s) and {status.ahead} local-only commit(s). The deployment is blocked until these changes are reviewed.</p>{status.localFiles.length ? <ul>{status.localFiles.map(file => <li key={file}><code>{file}</code></li>)}</ul> : null}<a href="https://github.com/SEJED-DEV/Phoenix-Rp" target="_blank" rel="noreferrer">Review repository changes ↗</a></section> : null}

      <section className="staff-update-panel">
        <div className="staff-update-panel-head"><div><small>INCOMING RELEASE</small><h2>Changes awaiting review</h2></div><span>{status.commits.length} recent commits shown</span></div>
        {status.behind === 0 ? <p className="staff-update-muted">The live application is aligned with GitHub main.</p> : <div className="staff-update-commits">{status.commits.map(commit => <article key={commit.sha}><div><strong>{commit.subject}</strong><small>{commit.author} · {new Date(commit.date).toLocaleString()}</small></div><a href={"https://github.com/SEJED-DEV/Phoenix-Rp/commit/" + commit.sha} target="_blank" rel="noreferrer">{commit.sha.slice(0, 7)} ↗</a></article>)}</div>}
        {status.changedFiles.length ? <div className="staff-update-files"><h3>Changed files</h3>{status.changedFiles.slice(0, 40).map(file => <div key={file.status + file.path}><b>{file.status}</b><code>{file.path}</code></div>)}</div> : null}
      </section>
      <p className="staff-update-help">Need help? <a href="https://sejed.dev/support" target="_blank" rel="noreferrer">Contact Sejed.dev Support</a>.</p>
    </main>
  );
}
