import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const insert = vi.fn(async () => ({ error: null }));
  const selectNames = vi.fn(async () => ({ data: [], error: null }));
  const orderLimitMaybeSingle = vi.fn(async () => ({ data: { sort_order: 7 }, error: null }));
  const limit = vi.fn(() => ({ maybeSingle: orderLimitMaybeSingle }));
  const order = vi.fn(() => ({ limit }));
  const selectSort = vi.fn(() => ({ order }));
  const deleteIn = vi.fn(async () => ({ error: null }));
  const deleteRows = vi.fn(() => ({ in: deleteIn }));
  const from = vi.fn((table: string) => {
    if (table === "staff_roles") return { select: (cols: string) => cols === "name" ? selectNames() : selectSort(), insert };
    if (table === "discord_role_sync_exclusions") return { delete: deleteRows };
    return {};
  });
  return {
    getSession: vi.fn(),
    getUserAccess: vi.fn(),
    isOwner: vi.fn(),
    createAdminClient: vi.fn(() => ({ from })),
    fetchDiscordRoles: vi.fn(),
    logEvent: vi.fn(async () => undefined),
    insert, selectNames, orderLimitMaybeSingle, deleteRows, deleteIn,
  };
});

vi.mock("@/lib/auth", () => ({ getSession: mocks.getSession }));
vi.mock("@/lib/staff/access", () => ({ getUserAccess: mocks.getUserAccess, isOwner: mocks.isOwner }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: mocks.createAdminClient }));
vi.mock("@/lib/discord-roles", () => ({ fetchDiscordRoles: mocks.fetchDiscordRoles, mapDiscordRoles: (r: unknown) => Array.isArray(r) ? r : [] }));
vi.mock("@/lib/audit", () => ({ logEvent: mocks.logEvent }));

import { POST } from "../route";

describe("POST /api/staff/roles/import-discord", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSession.mockResolvedValue({ userId: "owner", username: "Owner" });
    mocks.getUserAccess.mockResolvedValue({ permissions: ["roles.manage"] });
    mocks.isOwner.mockReturnValue(true);
    mocks.fetchDiscordRoles.mockResolvedValue({ ok: true, roles: [
      { id: "a", name: "Low", color: "#111111", position: 20 },
      { id: "b", name: "High", color: "#222222", position: 30 },
    ] });
  });

  it("imports selected roles sorted by Discord position desc and appends after max", async () => {
    const res = await POST(new Request("http://localhost/api/staff/roles/import-discord", {
      method: "POST",
      body: JSON.stringify({ roleIds: ["a", "b"] }),
    }));
    expect(res.status).toBe(200);
    expect(mocks.deleteIn).toHaveBeenCalledWith("discord_role_id", ["a", "b"]);
    expect(mocks.insert).toHaveBeenCalledWith([
      expect.objectContaining({ name: "High", sort_order: 8 }),
      expect.objectContaining({ name: "Low", sort_order: 9 }),
    ]);
  });
});
