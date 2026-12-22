import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApplicationFormEditor } from "@/components/ApplicationFormEditor";
import type { ApplicationForm } from "@/lib/applications";

const form: ApplicationForm = {
  id: "f1", slug: "whitelist", title: "Character Application", subtitle: "Season III", introEn: "Intro", introAr: "مقدمة",
  active: true, allowedDiscordRoleIds: [], excludedDiscordRoleIds: [], requiredDiscordRoleIds: [], createdAt: "", updatedAt: "",
  fields: [{ key: "fullName", labelEn: "01. Full name", labelAr: "الاسم", type: "textarea", required: true, points: 5 }],
};

describe("ApplicationFormEditor", () => {
  it("adds a field row and saves fields with eligible role IDs", async () => {
    const fetchMock = vi.fn<(url: RequestInfo | URL, init?: RequestInit) => Promise<{ ok: boolean; json: () => Promise<unknown> }>>();
    fetchMock.mockImplementation(async () => ({ ok: true, json: async () => ({ form }) }));
    vi.stubGlobal("fetch", fetchMock);
    render(
      <ApplicationFormEditor
        form={form}
        discordRoles={[{ id: "111", name: "Whitelister", color: "#fff", position: 5 }]}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /add field/i }));
    expect(screen.getByDisplayValue("field_2")).toBeInTheDocument();
    expect(screen.getByText(/total points: 5/i)).toBeInTheDocument();

    const eligibleRoles = screen.getByText("Eligible roles").closest(".app-admin-role-rule");
    expect(eligibleRoles).not.toBeNull();
    fireEvent.click(within(eligibleRoles as HTMLElement).getByLabelText("Whitelister"));
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/staff/applications/whitelist");
    expect(init?.method).toBe("PATCH");
    const body = JSON.parse(String(init?.body));
    expect(body.fields).toHaveLength(2);
    expect(body.allowedDiscordRoleIds).toEqual(["111"]);
    vi.unstubAllGlobals();
  });
});
