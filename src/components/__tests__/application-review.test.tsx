import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApplicationReview } from "@/components/ApplicationReview";
import type { ApplicationForm, ApplicationSubmission } from "@/lib/applications";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

const form: ApplicationForm = {
  id: "f1", slug: "whitelist", title: "Character Application", subtitle: "", introEn: "", introAr: "",
  active: true, allowedDiscordRoleIds: [], excludedDiscordRoleIds: [], requiredDiscordRoleIds: [], createdAt: "", updatedAt: "",
  fields: [
    { key: "fullName", labelEn: "01. Full name", labelAr: "الاسم", type: "textarea", required: true, points: 50 },
    { key: "story", labelEn: "02. Story", labelAr: "القصة", type: "textarea", required: true, points: 50 },
  ],
};

const submission: ApplicationSubmission = {
  id: "s1", formId: "f1", discordId: "u1", username: "Applicant",
  answers: { fullName: "John Doe", extraLegacy: "Legacy answer" },
  scores: {}, status: "pending", totalScore: null,
  reviewerId: null, reviewerName: null, reviewNote: null,
  createdAt: "2026-12-21T00:00:00Z", reviewedAt: null,
};

describe("ApplicationReview", () => {
  it("caps score input, shows total, and posts approve", async () => {
    const fetchMock = vi.fn<(url: RequestInfo | URL, init?: RequestInit) => Promise<{ ok: boolean; json: () => Promise<unknown> }>>();
    fetchMock.mockImplementation(async () => ({ ok: true, json: async () => ({ submission }) }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("confirm", vi.fn(() => false));
    render(<ApplicationReview form={form} submissions={[submission]} />);

    fireEvent.click(screen.getByRole("button", { name: /Applicant/i }));
    expect(screen.getByText("Legacy answer")).toBeInTheDocument();
    expect(screen.getByText(/extra Legacy/i)).toBeInTheDocument();

    const inputs = screen.getAllByRole("spinbutton");
    fireEvent.change(inputs[0], { target: { value: "99" } });
    fireEvent.change(inputs[1], { target: { value: "50" } });
    expect(inputs[0]).toHaveValue(50);
    expect(screen.getByText(/total: 100/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^approve$/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/staff/applications/submissions/s1");
    expect(init?.method).toBe("PATCH");
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({ status: "approved", scores: { fullName: 50, story: 50 }, totalScore: 100 });
    vi.unstubAllGlobals();
  });
});
