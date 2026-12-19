import { fireEvent, render, screen } from "@testing-library/react";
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
    permissions: ["panel.access"],
  },
  {
    id: "user",
    name: "User",
    color: "#8aa0b8",
    icon: "user",
    description: "",
    locked: false,
    is_system: true,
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
});
