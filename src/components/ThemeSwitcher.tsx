"use client";

import { useEffect, useId, useRef, useState } from "react";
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
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={`theme-menu${open ? " is-open" : ""}`} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="theme-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Theme: ${labels[theme]}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="theme-option-icon" aria-hidden="true">
          {ICONS[theme]}
        </span>
        <span className="theme-trigger-label">{labels[theme]}</span>
        <svg className="theme-caret" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <div id={menuId} className="theme-popover" role="radiogroup" aria-label="Color theme">
          {themes.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={theme === t}
              className={`theme-menu-item${theme === t ? " is-active" : ""}`}
              onClick={() => {
                setTheme(t);
                setOpen(false);
              }}
            >
              <span className="theme-option-icon" aria-hidden="true">
                {ICONS[t]}
              </span>
              <span className="theme-menu-label">{labels[t]}</span>
              {theme === t ? <span className="theme-check" aria-hidden="true">✓</span> : null}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
