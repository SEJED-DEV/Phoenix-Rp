import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// globals are disabled, so Testing Library cannot register its own cleanup.
afterEach(() => cleanup());

// next/font is compiled by Next; mock it for unit tests.
vi.mock("next/font/google", () => ({
  DM_Sans: () => ({ variable: "font-body" }),
  Geist: () => ({ variable: "font-geist-sans" }),
  Geist_Mono: () => ({ variable: "font-geist-mono" }),
}));
