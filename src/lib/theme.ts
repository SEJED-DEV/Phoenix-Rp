export const THEMES = ["phoenix", "light", "dark", "system"] as const;

export type Theme = (typeof THEMES)[number];

export const DEFAULT_THEME: Theme = "phoenix";

export const THEME_COOKIE = "phoenix-theme";
export const VISITOR_COOKIE = "phoenix-vid";

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

export const THEME_LABELS: Record<Theme, string> = {
  phoenix: "Phoenix",
  light: "Light",
  dark: "Dark",
  system: "System",
};
