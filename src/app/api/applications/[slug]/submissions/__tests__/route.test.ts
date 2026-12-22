import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  createAdminClient: vi.fn(),
  getFormBySlug: vi.fn(),
  checkApplyEligibility: vi.fn(),
  insertSubmission: vi.fn(),
  logEvent: vi.fn(async () => undefined),
  notifyApplicationStaff: vi.fn(async () => undefined),
  notifyApplicant: vi.fn(async () => undefined),
}));

vi.mock("@/lib/auth", () => ({ getSession: mocks.getSession }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: mocks.createAdminClient }));
vi.mock("@/lib/applications-db", () => ({ getFormBySlug: mocks.getFormBySlug, insertSubmission: mocks.insertSubmission }));
vi.mock("@/lib/applications-access", () => ({ checkApplyEligibility: mocks.checkApplyEligibility }));
vi.mock("@/lib/audit", () => ({ logEvent: mocks.logEvent }));
vi.mock("@/lib/application-notifications", () => ({
  notifyApplicationStaff: mocks.notifyApplicationStaff,
  notifyApplicant: mocks.notifyApplicant,
}));

import type { ApplicationDb } from "@/lib/applications-db";
import { POST } from "../route";

const form = {
  id: "f1", slug: "whitelist", title: "Character Application", subtitle: "", introEn: "", introAr: "",
  active: true, allowedDiscordRoleIds: [], createdAt: "", updatedAt: "",
  fields: [{ key: "name", labelEn: "Name", labelAr: "N", type: "textarea", required: true, points: 1 }],
};

describe("POST /api/applications/[slug]/submissions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createAdminClient.mockReturnValue({} as unknown as ApplicationDb);
    mocks.getSession.mockResolvedValue({ userId: "u1", username: "User" });
    mocks.getFormBySlug.mockResolvedValue(form);
    mocks.checkApplyEligibility.mockResolvedValue({ ok: true });
    mocks.insertSubmission.mockResolvedValue({ id: "sub1" });
  });

  it("returns 400 invalid_answers and does not insert", async () => {
    const req = new Request("http://localhost/api/applications/whitelist/submissions", { method: "POST", body: JSON.stringify({}) });
    const res = await POST(req, { params: Promise.resolve({ slug: "whitelist" }) });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid_answers" });
    expect(mocks.insertSubmission).not.toHaveBeenCalled();
  });

  it("returns 401 when login is required", async () => {
    mocks.getSession.mockResolvedValue(null);
    mocks.checkApplyEligibility.mockResolvedValue({ ok: false, reason: "login_required", message: "Log in with Discord to apply." });
    const req = new Request("http://localhost/api/applications/whitelist/submissions", { method: "POST", body: JSON.stringify({ name: "ok" }) });
    const res = await POST(req, { params: Promise.resolve({ slug: "whitelist" }) });
    expect(res.status).toBe(401);
  });

  it("inserts a valid submission", async () => {
    const req = new Request("http://localhost/api/applications/whitelist/submissions", { method: "POST", body: JSON.stringify({ name: "John" }) });
    const res = await POST(req, { params: Promise.resolve({ slug: "whitelist" }) });
    expect(res.status).toBe(201);
    expect(mocks.insertSubmission).toHaveBeenCalledWith(expect.anything(), { formId: "f1", discordId: "u1", username: "User", answers: { name: "John" } });
    expect(mocks.logEvent).toHaveBeenCalled();
    expect(mocks.notifyApplicationStaff).toHaveBeenCalledWith("Character Application", "whitelist", "sub1", "User");
    expect(mocks.notifyApplicant).toHaveBeenCalledWith("u1", "submitted", "Character Application", "sub1");
  });
});
