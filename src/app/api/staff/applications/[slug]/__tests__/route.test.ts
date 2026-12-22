import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireApplicationPermission: vi.fn(),
  createAdminClient: vi.fn(),
  getFormBySlug: vi.fn(),
  updateForm: vi.fn(),
  logEvent: vi.fn(async () => undefined),
}));

vi.mock("@/lib/staff/application-access", () => ({ requireApplicationPermission: mocks.requireApplicationPermission }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: mocks.createAdminClient }));
vi.mock("@/lib/applications-db", () => ({ getFormBySlug: mocks.getFormBySlug, updateForm: mocks.updateForm }));
vi.mock("@/lib/audit", () => ({ logEvent: mocks.logEvent }));

import { PATCH } from "../route";

const ctx = { params: Promise.resolve({ slug: "whitelist" }) };

describe("/api/staff/applications/[slug]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireApplicationPermission.mockResolvedValue({ ok: true, session: { userId: "u1", username: "Admin" }, userAgent: "ua", access: { permissions: ["applications.eligibility", "applications.questions"], roles: [] } });
    mocks.createAdminClient.mockReturnValue({});
    mocks.getFormBySlug.mockResolvedValue({ id: "f1", slug: "whitelist", title: "Character Application", subtitle: "", introEn: "", introAr: "", active: true, allowedDiscordRoleIds: [], fields: [{ key: "a", labelEn: "A", labelAr: "A", type: "textarea", required: true, points: 1 }] });
    mocks.updateForm.mockResolvedValue({ id: "f1", slug: "whitelist", title: "New" });
  });

  it("rejects invalid allowed role ids", async () => {
    const req = new Request("http://localhost", { method: "PATCH", body: JSON.stringify({ allowedDiscordRoleIds: ["ok", 1] }) });
    const res = await PATCH(req, ctx);
    expect(res.status).toBe(400);
  });

  it("patches a form", async () => {
    const req = new Request("http://localhost", { method: "PATCH", body: JSON.stringify({ title: "New", allowedDiscordRoleIds: ["123"] }) });
    const res = await PATCH(req, ctx);
    expect(res.status).toBe(200);
    expect(mocks.updateForm).toHaveBeenCalled();
  });
});
