"use client";

import { useState } from "react";
import type { ApplicationForm as FormType } from "@/lib/applications";
import type { ApplyEligibility } from "@/lib/applications-access";
import { clientLog } from "@/lib/client-log";

type Props = {
  form: FormType;
  eligibility: ApplyEligibility;
};

export function ApplicationForm({ form, eligibility }: Props) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  function setAnswer(key: string, value: string) {
    setAnswers((current) => ({ ...current, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    void clientLog("application.submit.click", { slug: form.slug });
    try {
      const res = await fetch(`/api/applications/${form.slug}/submissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(answers),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setMessage(data.message || (data.error === "invalid_answers" ? "Please fill in the required fields correctly." : "Could not submit your application. Please try again."));
        return;
      }
      setOk(true);
      setMessage("Application submitted. Staff will review it soon.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-form card">
      <div className="app-form-head">
        <p className="eyebrow">{form.subtitle || "Application"}</p>
        <h1 className="section-title">{form.title}</h1>
        <p className="section-lead">{form.introEn}</p>
        <p className="section-lead app-ar" lang="ar" dir="rtl">{form.introAr}</p>
      </div>

      {!eligibility.ok ? (
        <div className={`app-state ${eligibility.reason === "already_applied" ? "is-good" : ""}`}>
          <p className="app-state-msg">{eligibility.message}</p>
          {eligibility.reason === "login_required" ? (
            <a className="btn btn-primary" href="/api/auth/discord">Login with Discord</a>
          ) : null}
        </div>
      ) : ok ? (
        <div className="app-state is-good">
          <p className="app-state-msg">{message}</p>
        </div>
      ) : (
        <form className="app-questions" onSubmit={submit}>
          {form.fields.map((field, index) => (
            <div key={field.key} className="app-question">
              <label className="app-label" htmlFor={`app-${field.key}`}>
                <span className="app-label-en">{field.labelEn}</span>
                <span className="app-label-ar" lang="ar" dir="rtl">{field.labelAr}</span>
              </label>
              {field.type === "select" ? (
                <select
                  id={`app-${field.key}`}
                  className="cc-input"
                  value={answers[field.key] ?? ""}
                  onChange={(e) => setAnswer(field.key, e.target.value)}
                  required={field.required}
                >
                  <option value="">Select an option / اختر</option>
                  {(field.options ?? []).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : (
                <textarea
                  id={`app-${field.key}`}
                  className="cc-input cc-textarea app-textarea"
                  value={answers[field.key] ?? ""}
                  onChange={(e) => setAnswer(field.key, e.target.value)}
                  placeholder={field.placeholderEn || ""}
                  required={field.required}
                  rows={field.points >= 12 ? 5 : 3}
                />
              )}
              {field.rubricEn || field.rubricAr ? (
                <p className="app-note">{field.rubricEn || field.rubricAr}</p>
              ) : null}
              <span className="app-qnum">Question {index + 1}</span>
            </div>
          ))}

          {message ? <p className="cc-msg is-error">{message}</p> : null}

          <div className="app-footer">
            <p className="app-brand">TUNISIAN PHOENIX RP - SEASON III<br /><span>YOUR CHARACTER. YOUR STORY. YOUR LEGACY.</span></p>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Submitting..." : "Submit application"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
