import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteCustomiseManager } from "@/components/SiteCustomiseManager";
import { DEFAULT_SITE_CONFIG } from "@/lib/site-config";

const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: refreshMock }) }));

afterEach(() => {
  vi.unstubAllGlobals();
  refreshMock.mockReset();
});

describe("SiteCustomiseManager", () => {
  it("sends the nav section and refreshes site config after saving", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, persisted: { id: true }, warnings: ["Nav link 2 was skipped: a label and safe URL are required."], values: { navLinks: [] } }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<SiteCustomiseManager site={DEFAULT_SITE_CONFIG} />);
    fireEvent.click(screen.getByRole("button", { name: /taskbar/i }));
    fireEvent.click(screen.getByRole("button", { name: /save this section/i }));

    await waitFor(() => expect(refreshMock).toHaveBeenCalledTimes(1));
    const saveCall = fetchMock.mock.calls.find(([url]) => url === "/api/staff/site-customization");
    expect(saveCall).toBeDefined();
    const body = JSON.parse(String(saveCall![1].body));
    expect(body.section).toBe("nav");
    expect(body.navLinks).toBeDefined();
    expect(await screen.findByText(/Saved and verified/)).toBeInTheDocument();
    expect(screen.getByText(/Nav link 2 was skipped/)).toBeInTheDocument();
  });

  it("saves edited maintenance copy through the owner API", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, persisted: { id: true }, warnings: [], values: {} }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<SiteCustomiseManager site={DEFAULT_SITE_CONFIG} />);
    fireEvent.change(screen.getByLabelText("Maintenance title"), { target: { value: "Back at 6" } });
    fireEvent.click(screen.getAllByRole("button", { name: /save this section/i })[0]);

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/api/staff/site-customization", expect.objectContaining({ method: "PATCH" }))
    );
    const saveCall = fetchMock.mock.calls.find(([url]) => url === "/api/staff/site-customization");
    expect(saveCall).toBeDefined();
    const body = JSON.parse(String(saveCall![1].body));
    expect(body.section).toBe("maintenance");
    expect(body.maintenanceTitle).toBe("Back at 6");
    vi.unstubAllGlobals();
  });
});
