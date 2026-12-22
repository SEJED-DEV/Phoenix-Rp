"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ApplicationForm, ApplicationSubmission } from "@/lib/applications";
import type { DiscordRole } from "@/lib/discord-roles";
import { ApplicationFormEditor } from "./ApplicationFormEditor";
import { ApplicationReview } from "./ApplicationReview";

type Props = {
  form: ApplicationForm;
  submissions: ApplicationSubmission[];
  discordRoles: DiscordRole[];
  canViewSubmissions?: boolean;
  canReviewSubmissions?: boolean;
  canEditQuestions?: boolean;
  canManageEligibility?: boolean;
  canManageForms?: boolean;
};

export function ApplicationsManager({ form, submissions, discordRoles, canViewSubmissions = true, canReviewSubmissions = true, canEditQuestions = true, canManageEligibility = true, canManageForms = true }: Props) {
  const [tab, setTab] = useState<"questions" | "submissions">(() => canViewSubmissions ? "submissions" : "questions");

  return (
    <div className="app-admin">
      <div className="app-admin-tabs" role="tablist" aria-label="Application sections">
        {(canEditQuestions || canManageEligibility || canManageForms) ? <button type="button" role="tab" aria-selected={tab === "questions"} className={`btn btn-small ${tab === "questions" ? "btn-primary" : "btn-ghost"}`} onClick={() => setTab("questions")}>Form configuration</button> : null}
        {canViewSubmissions ? <button type="button" role="tab" aria-selected={tab === "submissions"} className={`btn btn-small ${tab === "submissions" ? "btn-primary" : "btn-ghost"}`} onClick={() => setTab("submissions")}>Submissions ({submissions.length})</button> : null}
      </div>
      {tab === "questions" && (canEditQuestions || canManageEligibility || canManageForms) ? <ApplicationFormEditor form={form} discordRoles={discordRoles} canEditQuestions={canEditQuestions} canManageEligibility={canManageEligibility} canManageForms={canManageForms} /> : null}
      {tab === "submissions" && canViewSubmissions ? <ApplicationReview form={form} submissions={submissions} canReview={canReviewSubmissions} /> : null}
    </div>
  );
}

export function ApplicationCreateForm() {
  const router = useRouter();
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    setError(false);
    try {
      const res = await fetch("/api/staff/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, title }),
      });
      const data = (await res.json().catch(() => ({}))) as { form?: { slug: string }; error?: string };
      if (!res.ok || !data.form) {
        setError(true);
        setMessage(`Could not create form: ${data.error || "unknown_error"}`);
        return;
      }
      router.push(`/staff/applications/${data.form.slug}`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="app-admin-create" onSubmit={create}>
      <div className="app-admin-grid">
        <label className="app-admin-field">
          <span>Slug</span>
          <input className="cc-input" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="e.g. staff-application" required />
        </label>
        <label className="app-admin-field">
          <span>Title</span>
          <input className="cc-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Staff Application" required />
        </label>
      </div>
      {message ? <p className={`cc-msg ${error ? "is-error" : ""}`}>{message}</p> : null}
      <button type="submit" className="btn btn-primary btn-small" disabled={busy}>{busy ? "Creating..." : "Create form"}</button>
    </form>
  );
}
