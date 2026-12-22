"use client";

import { useState } from "react";
import type { ApplicationField, ApplicationForm } from "@/lib/applications";
import type { DiscordRole } from "@/lib/discord-roles";

type Props = {
  form: ApplicationForm;
  discordRoles: DiscordRole[];
  canEditQuestions?: boolean;
  canManageEligibility?: boolean;
  canManageForms?: boolean;
};

function nextFieldKey(fields: ApplicationField[]) {
  let n = fields.length + 1;
  const keys = new Set(fields.map((f) => f.key));
  while (keys.has(`field_${n}`)) n += 1;
  return `field_${n}`;
}

export function ApplicationFormEditor({ form, discordRoles, canEditQuestions = true, canManageEligibility = true, canManageForms = true }: Props) {
  const [draft, setDraft] = useState<ApplicationForm>(form);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const totalPoints = draft.fields.reduce((sum, f) => sum + (Number.isFinite(f.points) ? f.points : 0), 0);

  function patchDraft(patch: Partial<ApplicationForm>) {
    setDraft((current) => ({ ...current, ...patch }));
    setSaved(false);
  }

  function patchField(index: number, patch: Partial<ApplicationField>) {
    setDraft((current) => ({
      ...current,
      fields: current.fields.map((f, i) => (i === index ? { ...f, ...patch } : f)),
    }));
    setSaved(false);
  }

  function addField() {
    setDraft((current) => ({
      ...current,
      fields: [
        ...current.fields,
        { key: nextFieldKey(current.fields), labelEn: "New question", labelAr: "سؤال جديد", type: "textarea", required: true, points: 0 },
      ],
    }));
    setSaved(false);
  }

  function removeField(index: number) {
    setDraft((current) => ({ ...current, fields: current.fields.filter((_, i) => i !== index) }));
    setSaved(false);
  }

  function moveField(index: number, delta: number) {
    setDraft((current) => {
      const next = [...current.fields];
      const target = index + delta;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, fields: next };
    });
    setSaved(false);
  }

  function toggleRole(rule: "allowedDiscordRoleIds" | "excludedDiscordRoleIds" | "requiredDiscordRoleIds", roleId: string) {
    setDraft((current) => {
      const selected = current[rule] ?? [];
      return { ...current, [rule]: selected.includes(roleId) ? selected.filter((id) => id !== roleId) : [...selected, roleId] };
    });
    setSaved(false);
  }

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/staff/applications/${form.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(canEditQuestions ? { title: draft.title, subtitle: draft.subtitle, introEn: draft.introEn, introAr: draft.introAr, fields: draft.fields } : {}),
          ...(canManageForms ? { active: draft.active } : {}),
          ...(canManageEligibility ? { allowedDiscordRoleIds: draft.allowedDiscordRoleIds, excludedDiscordRoleIds: draft.excludedDiscordRoleIds, requiredDiscordRoleIds: draft.requiredDiscordRoleIds } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setMessage(`Could not save: ${data.error || "unknown_error"}`);
        return;
      }
      setSaved(true);
      setMessage("Form saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-admin-editor">
      <div className="app-admin-bar">
        <h2 className="card-title">Form settings</h2>
        <span className="app-admin-points">Total points: {totalPoints}</span>
        <button type="button" className="btn btn-primary btn-small" onClick={save} disabled={busy || (!canEditQuestions && !canManageEligibility && !canManageForms)}>
          {busy ? "Saving..." : "Save changes"}
        </button>
      </div>
      {message ? <p className={`cc-msg ${saved ? "" : "is-error"}`}>{message}</p> : null}

      {canEditQuestions ? <div className="app-admin-grid">
        <label className="app-admin-field">
          <span>Title</span>
          <input className="cc-input" value={draft.title} onChange={(e) => patchDraft({ title: e.target.value })} />
        </label>
        <label className="app-admin-field">
          <span>Subtitle</span>
          <input className="cc-input" value={draft.subtitle} onChange={(e) => patchDraft({ subtitle: e.target.value })} />
        </label>
        <label className="app-admin-field">
          <span>Intro (English)</span>
          <textarea className="cc-input cc-textarea" value={draft.introEn} onChange={(e) => patchDraft({ introEn: e.target.value })} rows={3} />
        </label>
        <label className="app-admin-field">
          <span>Intro (Arabic)</span>
          <textarea className="cc-input cc-textarea" value={draft.introAr} onChange={(e) => patchDraft({ introAr: e.target.value })} rows={3} lang="ar" dir="rtl" />
        </label>
      </div> : null}

      {canManageForms ? <label className="app-admin-check">
        <input type="checkbox" checked={draft.active} onChange={(e) => patchDraft({ active: e.target.checked })} />
        <span>Form open for applications</span>
      </label> : null}

      {canManageEligibility ? <div className="app-admin-block">
        <h3 className="app-admin-subtitle">Eligibility & access rules</h3>
        <p className="panel-muted">Rules are checked against live Discord membership. A member must pass every configured rule.</p>
        {discordRoles.length === 0 ? <p className="panel-muted">Discord roles are unavailable. Eligibility rules cannot be configured right now.</p> : <>
          <div className="app-admin-role-rule"><div><strong>Eligible roles</strong><p className="panel-muted">Optional: member must have at least one selected role. Leave empty to allow everyone unless another rule blocks them.</p></div><div className="app-admin-roles">{discordRoles.map((role) => <label key={role.id} className="app-admin-check"><input type="checkbox" checked={draft.allowedDiscordRoleIds.includes(role.id)} onChange={() => toggleRole("allowedDiscordRoleIds", role.id)} /><span>{role.name}</span></label>)}</div></div>
          <div className="app-admin-role-rule"><div><strong>Blocked roles</strong><p className="panel-muted">Anyone with one or more selected roles is prevented from applying.</p></div><div className="app-admin-roles">{discordRoles.map((role) => <label key={role.id} className="app-admin-check"><input type="checkbox" checked={(draft.excludedDiscordRoleIds ?? []).includes(role.id)} onChange={() => toggleRole("excludedDiscordRoleIds", role.id)} /><span>{role.name}</span></label>)}</div></div>
          <div className="app-admin-role-rule"><div><strong>Required roles</strong><p className="panel-muted">Member must have every selected role, in addition to meeting the eligible-role rule.</p></div><div className="app-admin-roles">{discordRoles.map((role) => <label key={role.id} className="app-admin-check"><input type="checkbox" checked={(draft.requiredDiscordRoleIds ?? []).includes(role.id)} onChange={() => toggleRole("requiredDiscordRoleIds", role.id)} /><span>{role.name}</span></label>)}</div></div>
        </>}
      </div> : null}

      {canEditQuestions ? <div className="app-admin-block">
        <div className="app-admin-bar">
          <h3 className="app-admin-subtitle">Questions ({draft.fields.length})</h3>
          <button type="button" className="btn btn-secondary btn-small" onClick={addField}>Add field</button>
        </div>
        <div className="app-admin-fields">
          {draft.fields.map((field, index) => (
            <div key={`${field.key}-${index}`} className="app-admin-field-card">
              <div className="app-admin-bar">
                <strong>Question {index + 1}</strong>
                <div className="app-admin-actions">
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => moveField(index, -1)} disabled={index === 0} aria-label={`Move question ${index + 1} up`}>Up</button>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => moveField(index, 1)} disabled={index === draft.fields.length - 1} aria-label={`Move question ${index + 1} down`}>Down</button>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => removeField(index)} aria-label={`Remove question ${index + 1}`}>Remove</button>
                </div>
              </div>
              <div className="app-admin-grid">
                <label className="app-admin-field">
                  <span>Key</span>
                  <input className="cc-input" value={field.key} onChange={(e) => patchField(index, { key: e.target.value })} />
                </label>
                <label className="app-admin-field">
                  <span>Points</span>
                  <input type="number" min={0} step={1} className="cc-input" value={field.points} onChange={(e) => patchField(index, { points: Math.max(0, Number(e.target.value) || 0) })} />
                </label>
                <label className="app-admin-field">
                  <span>Type</span>
                  <select className="cc-input" value={field.type} onChange={(e) => patchField(index, { type: e.target.value === "select" ? "select" : "textarea" })}>
                    <option value="textarea">Textarea</option>
                    <option value="select">Select</option>
                  </select>
                </label>
                <label className="app-admin-check">
                  <input type="checkbox" checked={field.required} onChange={(e) => patchField(index, { required: e.target.checked })} />
                  <span>Required</span>
                </label>
                <label className="app-admin-field">
                  <span>Label (English)</span>
                  <input className="cc-input" value={field.labelEn} onChange={(e) => patchField(index, { labelEn: e.target.value })} />
                </label>
                <label className="app-admin-field">
                  <span>Label (Arabic)</span>
                  <input className="cc-input" value={field.labelAr} onChange={(e) => patchField(index, { labelAr: e.target.value })} lang="ar" dir="rtl" />
                </label>
                <label className="app-admin-field">
                  <span>Placeholder (English)</span>
                  <input className="cc-input" value={field.placeholderEn ?? ""} onChange={(e) => patchField(index, { placeholderEn: e.target.value })} />
                </label>
                <label className="app-admin-field">
                  <span>Placeholder (Arabic)</span>
                  <input className="cc-input" value={field.placeholderAr ?? ""} onChange={(e) => patchField(index, { placeholderAr: e.target.value })} lang="ar" dir="rtl" />
                </label>
                {field.type === "select" ? (
                  <label className="app-admin-field">
                    <span>Options (one per line)</span>
                    <textarea className="cc-input cc-textarea" value={(field.options ?? []).join("\n")} onChange={(e) => patchField(index, { options: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })} rows={3} />
                  </label>
                ) : null}
                <label className="app-admin-field">
                  <span>Rubric note (English)</span>
                  <input className="cc-input" value={field.rubricEn ?? ""} onChange={(e) => patchField(index, { rubricEn: e.target.value })} />
                </label>
                <label className="app-admin-field">
                  <span>Rubric note (Arabic)</span>
                  <input className="cc-input" value={field.rubricAr ?? ""} onChange={(e) => patchField(index, { rubricAr: e.target.value })} lang="ar" dir="rtl" />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div> : null}
    </div>
  );
}
