import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Template from "@/app/template";

describe("Template", () => {
  it("keeps the page-enter wrapper inside the named page swap", () => {
    const { container } = render(<Template><p>Page body</p></Template>);
    expect(screen.getByText("Page body")).toBeInTheDocument();
    expect(container.querySelector(".page-transition")).not.toBeNull();
  });

  it("wraps the fallback class in React's named ViewTransition", () => {
    const source = readFileSync(path.resolve(process.cwd(), "src/app/template.tsx"), "utf-8");
    expect(source).toContain('import { ViewTransition } from "react"');
    expect(source).toContain('<ViewTransition name="page-swap">');
    expect(source).toContain('<div className="page-transition">{children}</div>');
  });
});
