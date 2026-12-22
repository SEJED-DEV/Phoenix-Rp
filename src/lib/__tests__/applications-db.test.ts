import { describe, expect, it, vi } from "vitest";
import { getFormBySlug, hasPendingSubmission, updateSubmissionReview, type ApplicationDb } from "@/lib/applications-db";

function makeDb(result: unknown) {
  const maybeSingle = vi.fn(async () => ({ data: result, error: null }));
  const inFilter = vi.fn(() => ({ maybeSingle }));
  const eq3 = vi.fn(() => ({ maybeSingle, in: inFilter }));
  const eq2 = vi.fn(() => ({ eq: eq3, maybeSingle }));
  const eq = vi.fn(() => ({ eq: eq2, maybeSingle }));
  const select = vi.fn(() => ({ eq, maybeSingle }));
  const updateEq = vi.fn(() => ({ select: vi.fn(() => ({ maybeSingle: vi.fn(async () => ({ data: result, error: null })) })) }));
  const update = vi.fn<(payload: Record<string, unknown>) => { eq: typeof updateEq }>();
  update.mockImplementation(() => ({ eq: updateEq }));
  const from = vi.fn(() => ({ select, update }));
  return {
    db: { from } as unknown as ApplicationDb,
    calls: { select, eq, eq2, eq3, inFilter, update, updateEq },
  };
}

describe("applications-db", () => {
  it("maps form rows to camelCase and returns null when missing", async () => {
    const stub = makeDb({ id: "f1", slug: "whitelist", title: "Character Application", subtitle: "sub", intro_en: "en", intro_ar: "ar", fields: [], active: true, allowed_discord_role_ids: ["1"], created_at: "c", updated_at: "u" });
    const form = await getFormBySlug(stub.db, "whitelist");
    expect(form?.allowedDiscordRoleIds).toEqual(["1"]);
    expect(form?.introEn).toBe("en");

    const empty = makeDb(null);
    expect(await getFormBySlug(empty.db, "missing")).toBeNull();
  });

  it("checks pending and on-hold submissions by status", async () => {
    const stub = makeDb({ id: "s1" });
    await hasPendingSubmission(stub.db, "form1", "user1");
    expect(stub.calls.eq).toHaveBeenCalledWith("form_id", "form1");
    expect(stub.calls.eq2).toHaveBeenCalledWith("discord_id", "user1");
    expect(stub.calls.eq3).toHaveBeenCalledWith("status", ["pending", "on_hold"]);
    expect(stub.calls.inFilter).toHaveBeenCalledWith("status", ["pending", "on_hold"]);
  });

  it("writes review fields and reviewed_at", async () => {
    const stub = makeDb({ id: "s1", form_id: "f1", discord_id: "u", username: "U", answers: {}, scores: { a: 1 }, status: "approved", total_score: 1, reviewer_id: "r", reviewer_name: "R", review_note: "ok", created_at: "c", reviewed_at: "now" });
    await updateSubmissionReview(stub.db, "s1", { status: "approved", scores: { a: 1 }, totalScore: 1, reviewerId: "r", reviewerName: "R", reviewNote: "ok" });
    const payload = stub.calls.update.mock.calls[0][0];
    expect(payload.status).toBe("approved");
    expect(payload.total_score).toBe(1);
    expect(payload.reviewer_name).toBe("R");
    expect(typeof payload.reviewed_at).toBe("string");
  });
});
