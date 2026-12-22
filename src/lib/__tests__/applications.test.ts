import { describe, expect, it } from "vitest";
import {
  WHITELIST_FORM_SEED,
  calculateTotalScore,
  validateApplicationAnswers,
  validateReviewInput,
  type ApplicationForm,
} from "@/lib/applications";

describe("application validators", () => {
  it("seeds the exact 12 whitelist fields with a 100-point total", () => {
    expect(WHITELIST_FORM_SEED.slug).toBe("whitelist");
    expect(WHITELIST_FORM_SEED.fields).toHaveLength(12);
    expect(WHITELIST_FORM_SEED.fields.map((f) => f.points)).toEqual([5, 10, 8, 12, 12, 5, 12, 10, 8, 0, 18, 0]);
    expect(WHITELIST_FORM_SEED.fields.reduce((sum, f) => sum + f.points, 0)).toBe(100);
    expect(calculateTotalScore(WHITELIST_FORM_SEED.fields, {})).toBe(0);
  });

  it("rejects missing required answers and invalid select options", () => {
    const form = { ...WHITELIST_FORM_SEED, id: "f", createdAt: "", updatedAt: "" } as ApplicationForm;
    expect(validateApplicationAnswers(form, {})).toEqual({ ok: false, error: "invalid_answers" });
    const bad = Object.fromEntries(form.fields.map((f) => [f.key, f.type === "select" ? "No thanks" : "answer"]));
    expect(validateApplicationAnswers(form, bad)).toEqual({ ok: false, error: "invalid_answers" });
  });

  it("caps review scores at each field's points", () => {
    const form = { ...WHITELIST_FORM_SEED, id: "f", createdAt: "", updatedAt: "" } as ApplicationForm;
    const result = validateReviewInput(form, {
      status: "approved",
      scores: { fullNameAgeOccupation: 99, birthChildhood: 10 },
    });
    expect(result).toMatchObject({ ok: true, totalScore: 15 });
    if (result.ok) expect(result.scores.fullNameAgeOccupation).toBe(5);
  });
});
