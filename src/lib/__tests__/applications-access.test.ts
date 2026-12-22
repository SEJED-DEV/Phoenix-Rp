import { beforeEach, describe, expect, it, vi } from "vitest";
import { checkApplyEligibility } from "@/lib/applications-access";
import type { ApplicationForm } from "@/lib/applications";
import type { ApplicationDb } from "@/lib/applications-db";
import { hasPendingSubmission } from "@/lib/applications-db";
import { fetchDiscordMemberRoleIds } from "@/lib/discord-members";

vi.mock("@/lib/applications-db", () => ({
  hasPendingSubmission: vi.fn(),
}));
vi.mock("@/lib/discord-members", () => ({
  fetchDiscordMemberRoleIds: vi.fn(),
}));

const form: ApplicationForm = {
  id: "f1", slug: "whitelist", title: "Character Application", subtitle: "", introEn: "", introAr: "",
  fields: [], active: true, allowedDiscordRoleIds: [], excludedDiscordRoleIds: [], requiredDiscordRoleIds: [], createdAt: "", updatedAt: "",
};
const db = {} as ApplicationDb;

describe("checkApplyEligibility", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(hasPendingSubmission).mockResolvedValue(false);
  });

  it("allows logged-in member when no roles are configured", async () => {
    const res = await checkApplyEligibility(db, form, { userId: "u1" });
    expect(res).toEqual({ ok: true });
    expect(fetchDiscordMemberRoleIds).not.toHaveBeenCalled();
  });

  it("rejects when member lacks required role", async () => {
    vi.mocked(fetchDiscordMemberRoleIds).mockResolvedValue({ ok: true, roleIds: ["x"] });
    const res = await checkApplyEligibility(db, { ...form, allowedDiscordRoleIds: ["y"] }, { userId: "u1" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("ineligible_role");
  });

  it("fails closed when Discord lookup fails", async () => {
    vi.mocked(fetchDiscordMemberRoleIds).mockResolvedValue({ ok: false, error: "discord_request_failed" });
    const res = await checkApplyEligibility(db, { ...form, allowedDiscordRoleIds: ["y"] }, { userId: "u1" });
    expect(res).toMatchObject({ ok: false, reason: "discord_lookup_failed" });
  });

  it("blocks duplicate pending application", async () => {
    vi.mocked(hasPendingSubmission).mockResolvedValue(true);
    const res = await checkApplyEligibility(db, form, { userId: "u1" });
    expect(res).toMatchObject({ ok: false, reason: "already_applied" });
  });
});
