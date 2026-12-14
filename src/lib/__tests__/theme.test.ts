import { describe, expect, it } from "vitest";
import { DEFAULT_THEME, THEMES, isTheme } from "@/lib/theme";

describe("theme constants", () => {
  it("exposes the 4 supported themes", () => {
    expect(THEMES).toEqual(["phoenix", "light", "dark", "system"]);
  });

  it("defaults to phoenix", () => {
    expect(DEFAULT_THEME).toBe("phoenix");
  });

  it("validates known themes", () => {
    for (const t of THEMES) expect(isTheme(t)).toBe(true);
    expect(isTheme("nope")).toBe(false);
    expect(isTheme(null)).toBe(false);
  });
});
