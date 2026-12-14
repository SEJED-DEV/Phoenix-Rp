import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// next/font is compiled by Next; mock it for unit tests.
vi.mock("next/font/google", () => ({
  DM_Sans: () => ({ variable: "font-body" }),
  Geist: () => ({ variable: "font-geist-sans" }),
  Geist_Mono: () => ({ variable: "font-geist-mono" }),
}));
