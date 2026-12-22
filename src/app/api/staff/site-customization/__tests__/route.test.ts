import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const maybeSingle = vi.fn();
  const savedSingle = vi.fn();
  const upsertSelect = vi.fn(() => ({ single: savedSingle }));
  const upsert = vi.fn(() => ({ select: upsertSelect }));
  const selectEq = vi.fn(() => ({ maybeSingle }));
  const select = vi.fn(() => ({ eq: selectEq }));
  const from = vi.fn(() => ({ select, upsert }));
  return {
    getSession: vi.fn(),
    getUserAccess: vi.fn(),
    isOwner: vi.fn(),
    createAdminClient: vi.fn(() => ({ from })),
    logEvent: vi.fn(async () => undefined),
    maybeSingle,
    savedSingle,
    upsertSelect,
    upsert,
    selectEq,
    select,
    from,
  };
});

vi.mock("@/lib/auth", () => ({ getSession: mocks.getSession }));
vi.mock("@/lib/staff/access", () => ({
  getUserAccess: mocks.getUserAccess,
  isOwner: mocks.isOwner,
}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: mocks.createAdminClient }));
vi.mock("@/lib/audit", () => ({ logEvent: mocks.logEvent }));

import { PATCH } from "../route";

describe("PATCH /api/staff/site-customization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSession.mockResolvedValue({ userId: "owner", username: "Owner" });
    mocks.getUserAccess.mockResolvedValue({ permissions: ["settings.manage"] });
    mocks.isOwner.mockReturnValue(true);
    mocks.maybeSingle.mockResolvedValue({ data: {}, error: null });
    mocks.savedSingle.mockResolvedValue({ data: { id: true }, error: null });
  });

  it("updates only the nav column and returns warnings", async () => {
    const res = await PATCH(new Request("http://localhost/api/staff/site-customization", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "nav",
        navLinks: [{ label: "Apply", href: "/apply" }, { label: "Bad", href: "javascript:alert(1)" }],
      }),
    }));

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.warnings).toContain("Nav link 2 was skipped: a label and safe URL are required.");
    expect(data.values).toEqual({ navLinks: [{ label: "Apply", href: "/apply", external: false }] });
    expect(mocks.upsert).toHaveBeenCalledWith({ id: true, nav_links: [{ label: "Apply", href: "/apply", external: false }] }, { onConflict: "id" });
    expect(mocks.logEvent).toHaveBeenCalledWith(expect.objectContaining({
      action: "staff.site-customization.update",
      details: { section: "nav", warningCount: 1 },
      page: "/staff/settings",
    }));
  });

  it("saves configurable destinations through the links section", async () => {
    const res = await PATCH(new Request("http://localhost/api/staff/site-customization", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "links",
        siteUrl: "https://phoenixrp.example",
        discordUrl: "https://discord.gg/new-invite",
        connectUrl: "fivem://connect/new-server",
        loginUrl: "/api/auth/login",
        botInviteUrl: "https://discord.com/oauth2/authorize?client_id=123",
      }),
    }));

    expect(res.status).toBe(200);
    expect(mocks.upsert).toHaveBeenCalledWith({
      id: true,
      site_url: "https://phoenixrp.example",
      discord_url: "https://discord.gg/new-invite",
      connect_url: "fivem://connect/new-server",
      login_url: "/api/auth/login",
      bot_invite_url: "https://discord.com/oauth2/authorize?client_id=123",
    }, { onConflict: "id" });
  });

  it("does not report success when the database fails to confirm the write", async () => {
    mocks.savedSingle.mockResolvedValue({ data: null, error: null });
    const res = await PATCH(new Request("http://localhost/api/staff/site-customization", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "nav", navLinks: [{ label: "Apply", href: "/apply" }] }),
    }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "site_settings_write_failed" });
    expect(mocks.logEvent).not.toHaveBeenCalled();
  });

  it("rejects literal null JSON without throwing", async () => {
    const res = await PATCH(new Request("http://localhost/api/staff/site-customization", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: "null",
    }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid_body" });
  });

  it("fails when the current row cannot be read", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: { message: "read denied" } });
    const res = await PATCH(new Request("http://localhost/api/staff/site-customization", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "nav", navLinks: [{ label: "Apply", href: "/apply" }] }),
    }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "site_settings_read_failed" });
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
});
