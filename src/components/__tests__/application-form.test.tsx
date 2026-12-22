import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApplicationForm } from "@/components/ApplicationForm";
import type { ApplicationForm as FormType } from "@/lib/applications";

vi.mock("@/lib/client-log", () => ({ clientLog: () => {} }));

const form: FormType = {
  id: "f1",
  slug: "whitelist",
  title: "Character Application",
  subtitle: "Season III - Project Eclipse character application.",
  introEn: "Welcome to Tunisian Phoenix RP!",
  introAr: "مرحباً بك في Tunisian Phoenix RP!",
  active: true,
  allowedDiscordRoleIds: [],
  excludedDiscordRoleIds: [],
  requiredDiscordRoleIds: [],
  createdAt: "",
  updatedAt: "",
  fields: [
    { key: "fullNameAgeOccupation", labelEn: "01. What is your character's full name, age, and occupation?", labelAr: "ما الاسم الكامل لشخصيتك وعمرها ومهنتها؟", type: "textarea", required: true, placeholderEn: "Full name, age, and occupation...", points: 5 },
    { key: "projectEclipse", labelEn: "09. Would you like your character to participate in the Season 3 storyline? If yes, how could your character naturally become involved?", labelAr: "هل ترغب في مشاركة شخصيتك في قصة الموسم الثالث؟", type: "select", required: true, options: ["Yes — نعم", "Maybe — ربما", "No — لا، أفضل قصتي الخاصة"], points: 8 },
  ],
};

describe("ApplicationForm", () => {
  it("shows login gate when not eligible to submit", () => {
    render(<ApplicationForm form={form} eligibility={{ ok: false, reason: "login_required", message: "Log in with Discord to apply." }} />);
    expect(screen.getByText(/Log in with Discord to apply/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /login with discord/i })).toHaveAttribute("href", "/api/auth/discord");
  });

  it("renders bilingual whitelist questions when eligible", () => {
    render(<ApplicationForm form={form} eligibility={{ ok: true }} />);
    expect(screen.getByText(/What is your character's full name/)).toBeInTheDocument();
    expect(screen.getByText(/ما الاسم الكامل لشخصيتك/)).toHaveAttribute("lang", "ar");
    expect(screen.getByRole("button", { name: /submit application/i })).toBeInTheDocument();
  });
});
