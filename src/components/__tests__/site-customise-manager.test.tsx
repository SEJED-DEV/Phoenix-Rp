import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteCustomiseManager } from "@/components/SiteCustomiseManager";
import { DEFAULT_SITE_CONFIG } from "@/lib/site-config";

afterEach(() => vi.unstubAllGlobals());

describe("SiteCustomiseManager", () => {
  it("saves edited maintenance copy through the owner API", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<SiteCustomiseManager site={DEFAULT_SITE_CONFIG} />);

    fireEvent.change(screen.getByLabelText("Maintenance title"), {
      target: { value: "Back at 6" },
    });

    // maintenance section is open by default
    fireEvent.click(screen.getByRole("button", { name: /save this section/i }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/staff/site-customization",
        expect.objectContaining({ method: "PATCH" })
      )
    );
    const saveCall = fetchMock.mock.calls.find(
      ([url]) => url === "/api/staff/site-customization"
    );
    expect(saveCall).toBeDefined();
    const body = JSON.parse(saveCall![1].body);
    expect(body.maintenanceTitle).toBe("Back at 6");
  });
});
