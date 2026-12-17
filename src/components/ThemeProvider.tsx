"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  THEME_LABELS,
  THEMES,
  isTheme,
  type Theme,
} from "@/lib/theme";

type ThemeContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  themes: typeof THEMES;
  labels: typeof THEME_LABELS;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = "phoenix-theme";
const VISITOR_KEY = "phoenix-visitor-id";

function getVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_KEY);
    if (existing && existing.length >= 8 && existing.length <= 128) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(VISITOR_KEY, id);
    // Also mirror to a cookie so server routes can read it even if cookies were cleared.
    document.cookie = `phoenix-vid=${encodeURIComponent(id)}; path=/; max-age=31536000; samesite=lax`;
    return id;
  } catch {
    return "anon";
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  // Hint to the browser for built-in form controls / scrollbars.
  const resolved =
    theme === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : theme;
  document.documentElement.style.colorScheme =
    resolved === "light" ? "light" : "dark";
}

export function ThemeProvider({
  initialTheme,
  children,
}: {
  initialTheme: Theme;
  children: React.ReactNode;
}) {
  const [theme, setThemeState] = useState<Theme>(initialTheme);

  // On mount: sync with DB (source of truth) so preference survives device resets.
  useEffect(() => {
    let cancelled = false;

    async function syncFromDb() {
      const visitorId = getVisitorId();
      try {
        const res = await fetch(`/api/theme?visitorId=${encodeURIComponent(visitorId)}`, {
          method: "GET",
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as { theme?: unknown; visitorId?: unknown };
        if (cancelled) return;
        if (typeof data.visitorId === "string") {
          try {
            localStorage.setItem(VISITOR_KEY, data.visitorId);
            document.cookie = `phoenix-vid=${encodeURIComponent(data.visitorId)}; path=/; max-age=31536000; samesite=lax`;
          } catch {
            /* ignore */
          }
        }
        if (isTheme(data.theme)) {
          setThemeState(data.theme);
          applyTheme(data.theme);
          try {
            localStorage.setItem(STORAGE_KEY, data.theme);
          } catch {
            /* ignore */
          }
        }
      } catch {
        // Fall back to localStorage value already applied.
        try {
          const stored = localStorage.getItem(STORAGE_KEY);
          if (!cancelled && isTheme(stored)) {
            setThemeState(stored);
            applyTheme(stored);
          }
        } catch {
          /* ignore */
        }
      }
    }

    // Apply initial theme on the client too (keeps color-scheme in sync).
    applyTheme(initialTheme);
    void syncFromDb();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep resolved color-scheme up to date when system preference changes.
  useEffect(() => {
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => applyTheme("system");
    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    const apply = () => {
      setThemeState(next);
      applyTheme(next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* ignore */
      }
    };

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };

    if (!prefersReduced && typeof doc.startViewTransition === "function") {
      document.documentElement.classList.add("theme-switching");
      const transition = doc.startViewTransition(apply);
      void transition.finished.finally(() => {
        document.documentElement.classList.remove("theme-switching");
      });
    } else if (!prefersReduced) {
      document.documentElement.classList.add("theme-switching");
      apply();
      window.setTimeout(() => {
        document.documentElement.classList.remove("theme-switching");
      }, 380);
    } else {
      apply();
    }

    // Persist to DB (and cookie) via API. visitorId is sent explicitly so
    // the preference survives device resets / cookie clearing.
    const visitorId = getVisitorId();
    void fetch("/api/theme", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: next, visitorId }),
    }).catch(() => {
      /* ignore - local state is already updated */
    });
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, themes: THEMES, labels: THEME_LABELS }),
    [theme, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
