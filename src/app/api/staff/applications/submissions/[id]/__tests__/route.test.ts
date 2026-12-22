import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireApplicationManage: vi.fn(),
  createAdminClient: vi.fn(),
  getSubmission: vi.fn(),
  updateSubmissionReview: vi.fn(),
  logEvent: vi.fn(async () => undefined),
}));

vi.mock("@/lib/staff/application-access", () => ({ requireApplicationManage: mocks.requireApplicationManage }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: mocks.createAdminClient }));
vi.mock("@/lib/applications-db", () => ({
  getSubmission: mocks.getSubmission,
  updateSubmissionReview: mocks.updateSubmissionReview,
}));
vi.mock("@/lib/audit", () => ({ logEvent: mocks.logEvent }));

import { PATCH } from "../route";

const ctx = { params: Promise.resolve({ id: "sub1" }) };

function makeDb(formRow: any) {
  const maybeSingle = vi.fn(async () => ({ data: formRow, error: null }));
  const eq = vi.fn(() => ({ maybeSingle }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  return { from };
}

describe("/api/staff/applications/submissions/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireApplicationManage.mockResolvedValue({ ok: true, session: { userId: "r1", username: "Reviewer" }, userAgent: "ua" });
    mocks.createAdminClient.mockReturnValue(makeDb({ id: "f1", slug: "whitelist", title: "Character Application", subtitle: "", intro_en: "", intro_ar: "", fields: [{ key: "q1", labelEn: "Q1", labelAr: "Q1", type: "textarea", required: true, points: 10 }], active: true, allowed_discord_role_ids: [], created_at: "", updated_at: "" }));
    mocks.getSubmission.mockResolvedValue({ id: "sub1", formId: "f1", status: "pending" });
    mocks.updateSubmissionReview.mockResolvedValue({ id: "sub1", status: "approved", totalScore: 8 });
  });

  it("saves a capped review score", async () => {
    const req = new Request("http://localhost", { method: "PATCH", body: JSON.stringify({ status: "approved", scores: { q1: 99 }, reviewNote: "ok" }) });
    const res = await PATCH(req, ctx as any);
    expect(res.status).toBe(200);
    expect(mocks.updateSubmissionReview).toHaveBeenCalledWith(expect.anything(), "sub1", expect.objectContaining({ status: "approved", totalScore: 10 }));
  });

  it("rejects invalid review payload", async () => {
    const req = new Request("http://localhost", { method: "PATCH", body: JSON.stringify({ status: "maybe" }) });
    const res = await PATCH(req, ctx as any);
    expect(res.status).toBe(400);
  });
});
