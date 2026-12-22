"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { calculateTotalScore, displayFieldLabel, type ApplicationForm, type ApplicationSubmission } from "@/lib/applications";

type Props = {
  form: ApplicationForm;
  submissions: ApplicationSubmission[];
  canReview?: boolean;
  currentUserId?: string;
  fullStaffPermissions?: boolean;
  staffApplicantIds?: string[];
};

type Filter = "all" | "pending" | "on_hold" | "approved" | "denied";

export function ApplicationReview({ form, submissions, canReview = true, currentUserId = "", fullStaffPermissions = false, staffApplicantIds = [] }: Props) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(submissions.find((s) => s.status === "pending" || s.status === "on_hold")?.id ?? submissions[0]?.id ?? null);
  const [scores, setScores] = useState<Record<string, number>>(() => {
    const initial = submissions.find((s) => s.id === (submissions.find((item) => item.status === "pending" || item.status === "on_hold")?.id ?? submissions[0]?.id));
    return initial?.scores ?? {};
  });
  const [reviewNote, setReviewNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState(false);

  const visible = useMemo(
    () => (filter === "all" ? submissions : submissions.filter((s) => s.status === filter)),
    [filter, submissions]
  );
  const selected = submissions.find((s) => s.id === selectedId) ?? visible[0] ?? null;

  const activeScores = selected && (selected.status === "pending" || selected.status === "on_hold")
    ? scores
    : (selected?.scores ?? scores);

  const total = calculateTotalScore(form.fields, activeScores);
  const maxPoints = form.fields.reduce((sum, f) => sum + f.points, 0);
  const isOwnApplication = selected?.discordId === currentUserId;
  const isStaffApplication = selected ? staffApplicantIds.includes(selected.discordId) : false;
  const canApproveSelected = canReview && !isOwnApplication && (!isStaffApplication || fullStaffPermissions) && total >= 70;

  function selectSubmission(id: string) {
    const sub = submissions.find((s) => s.id === id);
    setSelectedId(id);
    setScores(sub?.scores ?? {});
    setReviewNote(sub?.reviewNote ?? "");
    setMessage(null);
    setError(false);
  }

  function setScore(key: string, points: number, raw: number) {
    const capped = Math.min(Math.max(0, Number.isFinite(raw) ? raw : 0), Math.max(0, points));
    setScores((current) => ({ ...current, [key]: Math.round(capped * 100) / 100 }));
  }

  async function saveScores() {
    if (!selected || !canReview || isOwnApplication || busy) return;
    setBusy(true);
    setMessage(null);
    setError(false);
    try {
      const res = await fetch(`/api/staff/applications/submissions/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_scores", scores: activeScores, reviewNote }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; submission?: ApplicationSubmission };
      if (!res.ok || !data.submission) {
        setError(true);
        setMessage(`Could not save scores: ${data.error || "unknown_error"}`);
        return;
      }
      setScores(data.submission.scores ?? {});
      setMessage("Scores and review note saved. They will remain available when you return to this submission.");
      router.refresh();
    } catch {
      setError(true);
      setMessage("Could not save scores. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submit(status: "approved" | "denied" | "on_hold") {
    if (!selected || !canReview || isOwnApplication) return;
    if (status === "approved" && total < 70) { setError(true); setMessage("A minimum score of 70/100 is required before approval."); return; }
    if (status === "approved" && isStaffApplication && !fullStaffPermissions) { setError(true); setMessage("Only an administrator with every staff permission can approve a staff member’s application."); return; }
    const sendDiscordDm = window.confirm("Would you like to send the applicant a Discord direct message with this decision? Choose Cancel to continue without a DM.");
    const discordMessage = sendDiscordDm ? window.prompt("Write the Discord message to send to the applicant:", status === "approved" ? "Your application has been approved. Welcome to Phoenix RP!" : status === "denied" ? "Thank you for applying. Unfortunately, your application was not approved." : "Your application is currently on hold. A member of our staff would like to speak with you before making a final decision.") : "";
    if (sendDiscordDm && discordMessage === null) return;
    setBusy(true);
    setMessage(null);
    setError(false);
    try {
      const res = await fetch(`/api/staff/applications/submissions/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, scores: activeScores, totalScore: total, reviewNote, sendDiscordDm, discordMessage }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; discordDmSent?: boolean; discordDmError?: string | null };
      if (!res.ok) {
        setError(true);
        setMessage(`Could not save review: ${data.error || "unknown_error"}`);
        return;
      }
      setMessage(`Application ${status === "on_hold" ? "placed on hold" : status}.${sendDiscordDm ? data.discordDmSent ? " Discord DM sent." : " Decision saved, but the Discord DM could not be sent." : ""}`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const answerEntries = selected
    ? Object.entries(selected.answers).sort(([a], [b]) => {
        const ia = form.fields.findIndex((f) => f.key === a);
        const ib = form.fields.findIndex((f) => f.key === b);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      })
    : [];

  return (
    <div className="app-admin-review">
      <div className="app-admin-bar">
        <h2 className="card-title">Submissions ({submissions.length})</h2>
        <div className="app-admin-actions">
          {(["all", "pending", "on_hold", "approved", "denied"] as Filter[]).map((key) => (
            <button key={key} type="button" className={`btn btn-small ${filter === key ? "btn-primary" : "btn-ghost"}`} onClick={() => setFilter(key)}>
              {key === "all" ? "All" : key === "on_hold" ? "On hold" : key.charAt(0).toUpperCase() + key.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {message ? <p className={`cc-msg ${error ? "is-error" : ""}`}>{message}</p> : null}

      {visible.length === 0 ? (
        <p className="panel-muted">No submissions in this view.</p>
      ) : (
        <div className="app-admin-layout">
          <div className="app-admin-list">
            {visible.map((sub) => (
              <button
                key={sub.id}
                type="button"
                className={`app-admin-list-item ${selected?.id === sub.id ? "is-active" : ""}`}
                onClick={() => selectSubmission(sub.id)}
              >
                <strong>{sub.username}</strong>
                <span className="app-admin-meta">{sub.status === "on_hold" ? "On hold" : sub.status}{sub.totalScore !== null ? ` · ${sub.totalScore}/${maxPoints}` : ""}</span>
                <span className="app-admin-meta">{new Date(sub.createdAt).toLocaleString()}</span>
              </button>
            ))}
          </div>

          {selected ? (
            <div className="app-admin-detail">
              <div className="app-admin-bar">
                <h3 className="app-admin-subtitle">{selected.username} ({selected.discordId})</h3>
                <span className="app-admin-points">Total: {total} / {maxPoints}</span>
              </div>

              <div className="app-admin-answers">
                {answerEntries.map(([key, value]) => {
                  const field = form.fields.find((f) => f.key === key);
                  return (
                    <div key={key} className="app-admin-answer">
                      <div className="app-admin-answer-label">
                        <span>{displayFieldLabel(field, key)}</span>
                        {field?.labelAr ? <span lang="ar" dir="rtl" className="app-label-ar">{field.labelAr}</span> : null}
                      </div>
                      <div className="app-admin-answer-body" lang={field?.labelAr ? "ar" : undefined} dir={field?.labelAr ? "rtl" : undefined}>{value || "—"}</div>
                      {field?.rubricAr ? <p className="app-note" lang="ar" dir="rtl">{field.rubricAr}</p> : null}
                    </div>
                  );
                })}
              </div>

              {selected.status === "pending" || selected.status === "on_hold" ? (
                <div className="app-admin-scoring">
                  <h3 className="app-admin-subtitle">Rubric scores</h3>
                  {form.fields.filter((f) => f.points > 0).map((field) => (
                    <label key={field.key} className="app-admin-score-row">
                      <span>{displayFieldLabel(field, field.key)} <small>(max {field.points})</small></span>
                      <input
                        type="number"
                        className="cc-input app-admin-score-input"
                        min={0}
                        max={field.points}
                        step={1}
                        value={activeScores[field.key] ?? 0}
                        onChange={(e) => setScore(field.key, field.points, Number(e.target.value))}
                        disabled={busy || !canReview}
                        aria-label={`Score for ${displayFieldLabel(field, field.key)}`}
                      />
                    </label>
                  ))}
                  <label className="app-admin-field">
                    <span>Review note</span>
                    <textarea className="cc-input cc-textarea" value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} rows={3} disabled={!canReview} />
                  </label>
                  {isOwnApplication ? <p className="cc-msg is-error">You cannot review your own application.</p> : isStaffApplication && !fullStaffPermissions ? <p className="cc-msg is-error">This application belongs to a staff member. Approval is restricted to administrators with every staff permission.</p> : total < 70 ? <p className="panel-muted">Approval unlocks at 70/{maxPoints}. Current score: {total}/{maxPoints}.</p> : null}
                  {canReview ? <div className="app-admin-actions">
                    <button type="button" className="btn btn-secondary" onClick={() => void saveScores()} disabled={busy || isOwnApplication}>Save scores</button>
                    <button type="button" className="btn btn-primary" onClick={() => submit("approved")} disabled={busy || !canApproveSelected}>Approve</button>
                    <button type="button" className="btn btn-secondary" onClick={() => submit("denied")} disabled={busy || isOwnApplication}>Deny</button>
                    <button type="button" className="btn btn-ghost" onClick={() => submit("on_hold")} disabled={busy || isOwnApplication}>Put on hold</button>
                  </div> : <p className="panel-muted">You have view-only access to submissions.</p>}
                </div>
              ) : (
                <div className="app-admin-decision">
                  <p><strong>Decision:</strong> {selected.status} · {selected.totalScore ?? 0}/{maxPoints}</p>
                  {selected.reviewerName ? <p className="panel-muted">Reviewed by {selected.reviewerName}</p> : null}
                  {selected.reviewNote ? <p className="panel-muted">{selected.reviewNote}</p> : null}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
