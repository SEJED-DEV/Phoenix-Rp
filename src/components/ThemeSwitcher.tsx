"use client";

import { useTheme } from "./ThemeProvider";
import type { Theme } from "@/lib/theme";

const ICONS: Record<Theme, string> = {
  phoenix: "✦",
  light: "☀",
  dark: "☾",
  system: "◐",
};

export function ThemeSwitcher() {
  const { theme, setTheme, themes, labels } = useTheme();

  return (
    <div className="theme-switcher" role="radiogroup" aria-label="Color theme">
      {themes.map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={theme === t}
          className={`theme-option${theme === t ? " is-active" : ""}`}
          onClick={() => setTheme(t)}
          title={labels[t]}
        >
          <span className="theme-option-icon" aria-hidden="true">
            {ICONS[t]}
          </span>
          <span className="theme-option-label">{labels[t]}</span>
        </button>
      ))}
    </div>
  );
}
