import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import { ThemeProvider } from "@/components/ThemeProvider";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("Home page", () => {
  it("renders the main hero and live-site content", () => {
    render(
      <ThemeProvider initialTheme="phoenix">
        <Home />
      </ThemeProvider>
    );

    expect(screen.getByRole("heading", { name: /tunisian\s+rise\s+from the ashes\./i })).toBeInTheDocument();
    expect(screen.getAllByText(/Born from fire/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Tunisian FiveM roleplay/i)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /join the discord/i })[0]).toHaveAttribute(
      "href",
      "https://discord.gg/XWTehUwsNb"
    );
    expect(screen.getAllByText("cfx.re/join/bddk9b4").length).toBeGreaterThan(0);
    expect(screen.getByText("Law enforcement")).toBeInTheDocument();
    expect(screen.getByText("Emergency services")).toBeInTheDocument();
    expect(screen.getByText("Civilian life")).toBeInTheDocument();
    expect(screen.getByText("The underground")).toBeInTheDocument();
  });

  it("opens the theme dropdown with 4 options", () => {
    render(
      <ThemeProvider initialTheme="phoenix">
        <Home />
      </ThemeProvider>
    );

    const trigger = screen.getByRole("button", { name: /theme: phoenix/i });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const group = screen.getByRole("radiogroup", { name: /color theme/i });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Phoenix" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Light" })).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("radio", { name: "Dark" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "System" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(screen.queryByRole("radiogroup", { name: /color theme/i })).not.toBeInTheDocument();
  });
});
