import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireApplicationManage: vi.fn(),
  createAdminClient: vi.fn(),
  listForms: vi.fn(),
  listFormCounts: vi.fn(),
  createForm: vi.fn(),
  logEvent: vi.fn(async () => undefined),
}));

vi.mock("@/lib/staff/application-access", () => ({ requireApplicationManage: mocks.requireApplicationManage }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: mocks.createAdminClient }));
vi.mock("@/lib/applications-db", () => ({
  listForms: mocks.listForms,
  listFormCounts: mocks.listFormCounts,
  createForm: mocks.createForm,
}));
vi.mock("@/lib/audit", () => ({ logEvent: mocks.logEvent }));

import { GET, POST } from "../route";

describe("/api/staff/applications", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireApplicationManage.mockResolvedValue({ ok: true, session: { userId: "u1", username: "Admin" }, userAgent: "ua" });
    mocks.createAdminClient.mockReturnValue({});
    mocks.listForms.mockResolvedValue([{ id: "f1", slug: "whitelist" }]);
    mocks.listFormCounts.mockResolvedValue({ f1: { pending: 2, approved: 1, denied: 0 } });
    mocks.createForm.mockResolvedValue({ id: "f2", slug: "staff", title: "Staff" });
  });

  it("returns 404 when permission gate fails", async () => {
    mocks.requireApplicationManage.mockResolvedValue({ ok: false, response: new Response("not found", { status: 404 }) });
    const res = await GET(new Request("http://localhost/api/staff/applications"));
    expect(res.status).toBe(404);
  });

  it("lists forms with counts", async () => {
    const res = await GET(new Request("http://localhost/api/staff/applications"));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.forms[0].counts.pending).toBe(2);
  });

  it("creates a form", async () => {
    const req = new Request("http://localhost/api/staff/applications", { method: "POST", body: JSON.stringify({ slug: "staff", title: "Staff" }) });
    const res = await POST(req);
    expect(res.status).toBe(201);
    expect(mocks.createForm).toHaveBeenCalled();
    expect(mocks.logEvent).toHaveBeenCalled();
  });
});
