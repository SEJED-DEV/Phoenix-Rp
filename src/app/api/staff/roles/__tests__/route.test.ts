import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const single = vi.fn();
  const selectAfterInsert = vi.fn(() => ({ single }));
  const insert = vi.fn(() => ({ select: selectAfterInsert }));
  const orderLimitMaybeSingle = vi.fn();
  const limit = vi.fn(() => ({ maybeSingle: orderLimitMaybeSingle }));
  const order = vi.fn(() => ({ limit }));
  const select = vi.fn(() => ({ order }));
  const from = vi.fn((table: string) => {
    if (table === "staff_roles") return { select, insert };
    if (table === "staff_role_permissions") return { insert: vi.fn(async () => ({ error: null })) };
    return { select, insert };
  });
  return {
    getSession: vi.fn(),
    getUserAccess: vi.fn(),
    isOwner: vi.fn(),
    createAdminClient: vi.fn(() => ({ from })),
    listStaffRoles: vi.fn(),
    logEvent: vi.fn(async () => undefined),
    from, select, order, limit, orderLimitMaybeSingle, insert, selectAfterInsert, single,
  };
});

vi.mock("@/lib/auth", () => ({ getSession: mocks.getSession }));
vi.mock("@/lib/staff/access", () => ({ getUserAccess: mocks.getUserAccess, isOwner: mocks.isOwner }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: mocks.createAdminClient }));
vi.mock("@/lib/staff/roles", () => ({ listStaffRoles: mocks.listStaffRoles }));
vi.mock("@/lib/audit", () => ({ logEvent: mocks.logEvent }));

import { POST } from "../route";

describe("POST /api/staff/roles", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSession.mockResolvedValue({ userId: "owner", username: "Owner" });
    mocks.getUserAccess.mockResolvedValue({ permissions: ["roles.manage"] });
    mocks.isOwner.mockReturnValue(true);
    mocks.orderLimitMaybeSingle.mockResolvedValue({ data: { sort_order: 7 }, error: null });
    mocks.single.mockResolvedValue({ data: { id: "new", name: "Mod" }, error: null });
  });

  it("appends new role at max(sort_order)+1", async () => {
    const res = await POST(new Request("http://localhost/api/staff/roles", {
      method: "POST",
      body: JSON.stringify({ name: "Mod", color: "#111111", icon: "user", description: "", permissions: [] }),
    }));
    expect(res.status).toBe(200);
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ name: "Mod", sort_order: 8 }));
  });
});
