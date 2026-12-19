import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContextMenu } from "@/components/ContextMenu";
import { SiteConfigProvider } from "@/components/SiteConfigProvider";
import { DEFAULT_SITE_CONFIG } from "@/lib/site-config";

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

function stubMatchMedia(fine: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("pointer: fine") ? fine : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

describe("ContextMenu", () => {
  beforeEach(() => stubMatchMedia(true));
  afterEach(() => vi.unstubAllGlobals());

  it("replaces the native menu on right click and closes on Escape", async () => {
    render(
      <SiteConfigProvider value={DEFAULT_SITE_CONFIG}>
        <ContextMenu />
      </SiteConfigProvider>
    );

    const notCancelled = fireEvent.contextMenu(document, { clientX: 120, clientY: 140 });
    expect(notCancelled).toBe(false);

    const menu = await screen.findByRole("menu", { name: /quick menu/i });
    expect(menu).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /join discord/i })).toHaveAttribute(
      "href",
      DEFAULT_SITE_CONFIG.discordUrl
    );

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu", { name: /quick menu/i })).not.toBeInTheDocument();
  });

  it("renders owner-configured quick menu items", async () => {
    const site = {
      ...DEFAULT_SITE_CONFIG,
      contextMenuItems: [
        { id: "status", label: "Server status", href: "/status" },
        { id: "copy", label: "Copy the connect code", action: "copy_connect" as const },
      ],
    };
    render(
      <SiteConfigProvider value={site}>
        <ContextMenu />
      </SiteConfigProvider>
    );

    fireEvent.contextMenu(document, { clientX: 120, clientY: 140 });
    const menu = await screen.findByRole("menu", { name: /quick menu/i });
    expect(menu).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Server status" })).toHaveAttribute(
      "href",
      "/status"
    );
    expect(
      screen.getByRole("menuitem", { name: "Copy the connect code" })
    ).toBeInTheDocument();
  });

  it("keeps the native menu for text inputs", async () => {
    render(
      <>
        <input aria-label="field" />
        <ContextMenu />
      </>
    );

    const notCancelled = fireEvent.contextMenu(screen.getByLabelText("field"));
    expect(notCancelled).toBe(true);
    expect(screen.queryByRole("menu", { name: /quick menu/i })).not.toBeInTheDocument();
  });

  it("stays out of the way on touch devices", async () => {
    stubMatchMedia(false);
    render(<ContextMenu />);

    const notCancelled = fireEvent.contextMenu(document);
    expect(notCancelled).toBe(true);
    expect(screen.queryByRole("menu", { name: /quick menu/i })).not.toBeInTheDocument();
  });
});
