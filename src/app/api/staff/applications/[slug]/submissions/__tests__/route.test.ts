import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireApplicationAnyPermission: vi.fn(),
  createAdminClient: vi.fn(),
  getFormBySlug: vi.fn(),
  listSubmissions: vi.fn(),
}));

vi.mock("@/lib/staff/application-access", () => ({ requireApplicationAnyPermission: mocks.requireApplicationAnyPermission }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: mocks.createAdminClient }));
vi.mock("@/lib/applications-db", () => ({ getFormBySlug: mocks.getFormBySlug, listSubmissions: mocks.listSubmissions }));

import { GET } from "../route";

describe("/api/staff/applications/[slug]/submissions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireApplicationAnyPermission.mockResolvedValue({ ok: true, session: { userId: "u1" }, userAgent: "ua", access: { permissions: ["applications.view"], roles: [] } });
    mocks.createAdminClient.mockReturnValue({});
    mocks.getFormBySlug.mockResolvedValue({ id: "f1", slug: "whitelist" });
    mocks.listSubmissions.mockResolvedValue([{ id: "s1", status: "pending" }]);
  });

  it("lists submissions for a form", async () => {
    const req = new Request("http://localhost/api/staff/applications/whitelist/submissions?status=pending");
    const res = await GET(req, { params: Promise.resolve({ slug: "whitelist" }) });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.submissions).toHaveLength(1);
    expect(mocks.listSubmissions).toHaveBeenCalledWith(expect.anything(), "f1", "pending");
  });
});
