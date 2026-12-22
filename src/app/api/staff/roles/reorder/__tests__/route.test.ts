import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const updateEq = vi.fn();
  const update = vi.fn(() => ({ eq: updateEq }));
  const from = vi.fn(() => ({ update }));
  return {
    getSession: vi.fn(),
    getUserAccess: vi.fn(),
    isOwner: vi.fn(),
    createAdminClient: vi.fn(() => ({ from })),
    listStaffRoles: vi.fn(),
    logEvent: vi.fn(async () => undefined),
    from, update, updateEq,
  };
});

vi.mock("@/lib/auth", () => ({ getSession: mocks.getSession }));
vi.mock("@/lib/staff/access", () => ({ getUserAccess: mocks.getUserAccess, isOwner: mocks.isOwner }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: mocks.createAdminClient }));
vi.mock("@/lib/staff/roles", () => ({ listStaffRoles: mocks.listStaffRoles }));
vi.mock("@/lib/audit", () => ({ logEvent: mocks.logEvent }));

import { POST } from "../route";

const roles = [
  { id: "owner", name: "Owner", color: "", icon: "crown", description: "", locked: true, is_system: true, sort_order: 0, permissions: ["panel.access","roles.manage"] },
  { id: "admin", name: "Admin", color: "", icon: "shield", description: "", locked: false, is_system: true, sort_order: 1, permissions: ["panel.access","roles.manage"] },
  { id: "user", name: "User", color: "", icon: "user", description: "", locked: false, is_system: true, sort_order: 2, permissions: [] },
];

describe("POST /api/staff/roles/reorder", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSession.mockResolvedValue({ userId: "owner", username: "Owner" });
    mocks.getUserAccess.mockResolvedValue({ permissions: ["roles.manage"] });
    mocks.isOwner.mockReturnValue(true);
    mocks.listStaffRoles.mockResolvedValue(roles);
    mocks.updateEq.mockResolvedValue({ error: null });
  });

  it("rejects non-owner", async () => {
    mocks.isOwner.mockReturnValue(false);
    const res = await POST(new Request("http://localhost/api/staff/roles/reorder", { method: "POST", body: JSON.stringify({ orderedIds: ["owner","admin","user"] }) }));
    expect(res.status).toBe(404);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("updates sort_order sequentially and logs", async () => {
    const res = await POST(new Request("http://localhost/api/staff/roles/reorder", { method: "POST", body: JSON.stringify({ orderedIds: ["owner","user","admin"] }) }));
    expect(res.status).toBe(200);
    expect(mocks.update).toHaveBeenNthCalledWith(1, { sort_order: 0 });
    expect(mocks.update).toHaveBeenNthCalledWith(2, { sort_order: 1 });
    expect(mocks.update).toHaveBeenNthCalledWith(3, { sort_order: 2 });
    expect(mocks.updateEq).toHaveBeenCalledWith("id", "owner");
    expect(mocks.updateEq).toHaveBeenCalledWith("id", "user");
    expect(mocks.updateEq).toHaveBeenCalledWith("id", "admin");
    expect(mocks.logEvent).toHaveBeenCalledWith(expect.objectContaining({ action: "staff.role.reorder", details: { count: 3 } }));
  });

  it("returns validator errors", async () => {
    const res = await POST(new Request("http://localhost/api/staff/roles/reorder", { method: "POST", body: JSON.stringify({ orderedIds: ["admin","owner","user"] }) }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "owner_not_first" });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("rejects when no editable role keeps admin capability", async () => {
    mocks.listStaffRoles.mockResolvedValue([
      { ...roles[0] },
      { ...roles[1], permissions: ["panel.access"] },
      { ...roles[2] },
    ]);
    const res = await POST(new Request("http://localhost/api/staff/roles/reorder", { method: "POST", body: JSON.stringify({ orderedIds: ["owner","user","admin"] }) }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "admin_capability_required" });
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
