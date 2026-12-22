import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireApplicationManage: vi.fn(),
  createAdminClient: vi.fn(),
  getFormBySlug: vi.fn(),
  listSubmissions: vi.fn(),
}));

vi.mock("@/lib/staff/application-access", () => ({ requireApplicationManage: mocks.requireApplicationManage }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: mocks.createAdminClient }));
vi.mock("@/lib/applications-db", () => ({ getFormBySlug: mocks.getFormBySlug, listSubmissions: mocks.listSubmissions }));

import { GET } from "../route";

describe("/api/staff/applications/[slug]/submissions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireApplicationManage.mockResolvedValue({ ok: true, session: { userId: "u1" } });
    mocks.createAdminClient.mockReturnValue({});
    mocks.getFormBySlug.mockResolvedValue({ id: "f1", slug: "whitelist" });
    mocks.listSubmissions.mockResolvedValue([{ id: "s1", status: "pending" }]);
  });

  it("lists submissions for a form", async () => {
    const req = new Request("http://localhost/api/staff/applications/whitelist/submissions?status=pending");
    const res = await GET(req, { params: Promise.resolve({ slug: "whitelist" }) } as any);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.submissions).toHaveLength(1);
    expect(mocks.listSubmissions).toHaveBeenCalledWith(expect.anything(), "f1", "pending");
  });
});
