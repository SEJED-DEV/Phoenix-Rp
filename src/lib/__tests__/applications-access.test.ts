import { describe, expect, it, vi } from "vitest";
import { checkApplyEligibility } from "@/lib/applications-access";
import type { ApplicationForm } from "@/lib/applications";

vi.mock("@/lib/applications-db", () => ({
  hasPendingSubmission: vi.fn(),
}));
vi.mock("@/lib/discord-members", () => ({
  fetchDiscordMemberRoleIds: vi.fn(),
}));

import { hasPendingSubmission } from "@/lib/applications-db";
import { fetchDiscordMemberRoleIds } from "@/lib/discord-members";

const form: ApplicationForm = {
  id: "f1", slug: "whitelist", title: "Character Application", subtitle: "", introEn: "", introAr: "",
  fields: [], active: true, allowedDiscordRoleIds: [], createdAt: "", updatedAt: "",
};

describe("checkApplyEligibility", () => {
  it("allows logged-in member when no roles are configured", async () => {
    (hasPendingSubmission as any).mockResolvedValue(false);
    const res = await checkApplyEligibility({} as any, form, { userId: "u1" });
    expect(res).toEqual({ ok: true });
    expect(fetchDiscordMemberRoleIds).not.toHaveBeenCalled();
  });

  it("rejects when member lacks required role", async () => {
    (hasPendingSubmission as any).mockResolvedValue(false);
    (fetchDiscordMemberRoleIds as any).mockResolvedValue({ ok: true, roleIds: ["x"] });
    const res = await checkApplyEligibility({} as any, { ...form, allowedDiscordRoleIds: ["y"] }, { userId: "u1" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("ineligible_role");
  });

  it("fails closed when Discord lookup fails", async () => {
    (hasPendingSubmission as any).mockResolvedValue(false);
    (fetchDiscordMemberRoleIds as any).mockResolvedValue({ ok: false, error: "discord_request_failed" });
    const res = await checkApplyEligibility({} as any, { ...form, allowedDiscordRoleIds: ["y"] }, { userId: "u1" });
    expect(res).toMatchObject({ ok: false, reason: "discord_lookup_failed" });
  });

  it("blocks duplicate pending application", async () => {
    (hasPendingSubmission as any).mockResolvedValue(true);
    const res = await checkApplyEligibility({} as any, form, { userId: "u1" });
    expect(res).toMatchObject({ ok: false, reason: "already_applied" });
  });
});
