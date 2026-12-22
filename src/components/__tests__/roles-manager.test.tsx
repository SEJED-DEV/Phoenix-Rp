import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RolesManager, type RoleRow } from "@/components/RolesManager";

vi.mock("@/components/RoleIcon", () => ({ RoleIcon: () => <span /> }));
vi.mock("@/lib/client-log", () => ({ clientLog: async () => {} }));

const roles: RoleRow[] = [
  {
    id: "owner",
    name: "Owner",
    color: "#d86a4a",
    icon: "crown",
    description: "",
    locked: true,
    is_system: true,
    sort_order: 0,
    permissions: ["panel.access", "roles.manage"],
  },
  {
    id: "admin",
    name: "Admin",
    color: "#8aa0b8",
    icon: "shield",
    description: "",
    locked: false,
    is_system: true,
    sort_order: 1,
    permissions: ["panel.access", "roles.manage"],
  },
  {
    id: "user",
    name: "User",
    color: "#8aa0b8",
    icon: "user",
    description: "",
    locked: false,
    is_system: true,
    sort_order: 2,
    permissions: [],
  },
];

describe("RolesManager", () => {
  it("shows existing default roles and offers Discord roles to import", () => {
    render(
      <RolesManager
        initialRoles={roles}
        discordRoles={[
          { id: "10", name: "Moderator", color: "#5865f2", position: 4 },
        ]}
      />
    );

    const roleList = screen.getByText("Role list").closest("section");
    expect(roleList).not.toBeNull();
    expect(screen.getAllByText("Owner").length).toBeGreaterThan(0);
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("User")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /bring discord roles/i })
    );
    expect(
      screen.getByRole("checkbox", { name: /moderator/i })
    ).toBeInTheDocument();
  });

  it("moves a role down through the reorder endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true, roles }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<RolesManager initialRoles={roles} />);

    expect(screen.getByRole("button", { name: "Move Owner up" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Move Owner down" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Move Admin down" }));

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([url]) => url === "/api/staff/roles/reorder");
      expect(call).toBeDefined();
            const init = (call as [string, RequestInit])[1];
      expect(JSON.parse(String(init.body))).toEqual({ orderedIds: ["owner", "user", "admin"] });
    });
  });
});
