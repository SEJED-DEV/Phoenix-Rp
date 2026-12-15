import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ChangelogPage from "@/app/changelog/page";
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

describe("Changelog page", () => {
  it("renders the changelog heading and key entries", () => {
    render(
      <ThemeProvider initialTheme="phoenix">
        <ChangelogPage />
      </ThemeProvider>
    );

    expect(screen.getByRole("heading", { name: /changelog/i })).toBeInTheDocument();
    expect(screen.getByText(/Unreleased/i)).toBeInTheDocument();
    expect(screen.getAllByText(/desert/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Docs/i).length).toBeGreaterThan(0);
  });
});
