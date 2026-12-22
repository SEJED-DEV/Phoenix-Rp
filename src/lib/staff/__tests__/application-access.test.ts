import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getUserAccess: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getSession: mocks.getSession }));
vi.mock("@/lib/staff/access", () => ({ getUserAccess: mocks.getUserAccess }));

import { requireApplicationManage } from "../application-access";

describe("requireApplicationManage", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("returns 404 when not logged in", async () => {
    mocks.getSession.mockResolvedValue(null);
    const res = await requireApplicationManage(new Request("http://localhost"));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.response.status).toBe(404);
  });

  it("returns 404 when missing permission", async () => {
    mocks.getSession.mockResolvedValue({ userId: "u1" });
    mocks.getUserAccess.mockResolvedValue({ permissions: ["panel.access"] });
    const res = await requireApplicationManage(new Request("http://localhost"));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.response.status).toBe(404);
  });

  it("allows owner/staff with applications.manage", async () => {
    mocks.getSession.mockResolvedValue({ userId: "owner" });
    mocks.getUserAccess.mockResolvedValue({ permissions: ["panel.access", "applications.manage"] });
    const res = await requireApplicationManage(new Request("http://localhost"));
    expect(res.ok).toBe(true);
  });
});
