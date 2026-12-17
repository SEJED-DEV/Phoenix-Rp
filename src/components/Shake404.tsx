"use client";

import { useEffect, useRef } from "react";
import { App } from "@/lib/shake404/app";
import { useTheme } from "@/components/ThemeProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";

export interface Shake404Props {
  home?: string;
}

/**
 * The interactive 404 (vendored from SShehan716/shake-404, MIT).
 * Desert scene by default, themed to match the active Phoenix site theme.
 */
export function Shake404({ home = "/" }: Shake404Props) {
  const host = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const site = useSiteConfig();

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const html = document.documentElement;
    const prev = [html.style.overflow, document.body.style.overflow];
    html.style.overflow = document.body.style.overflow = "hidden";

    // Map the site theme onto the 404 palette so it feels native.
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const resolved = theme === "system" ? (prefersDark ? "dark" : "light") : theme;
    const palette =
      resolved === "light"
        ? {
            "--bg": "#f7f4f0",
            "--ink": "#1c1917",
            "--muted": "#5c5651",
            "--accent": "#b85e33",
            "--accent-ink": "#fffaf7",
          }
        : resolved === "dark"
          ? {
              "--bg": "#111214",
              "--ink": "#eceae7",
              "--muted": "#a8a8a6",
              "--accent": "#d48a5e",
              "--accent-ink": "#16110e",
            }
          : {
              // phoenix (default)
              "--bg": "#141210",
              "--ink": "#f2ede8",
              "--muted": "#b8b1a8",
              "--accent": "#d47a4a",
              "--accent-ink": "#1a120d",
            };
    let app: App | null = null;
    try {
      app = new App(el, {
        home,
        scene: "desert",
        brand: site.siteShortName,
        palette,
        dark: resolved !== "light",
      });
    } catch (err) {
      console.error(err);
      el.classList.add("s404-failed");
    }
    return () => {
      app?.destroy();
      [html.style.overflow, document.body.style.overflow] = prev;
    };
  }, [home, theme, site.siteShortName]);

  return (
    <>
      <div ref={host} className="s404" />
      <main className="s404-fallback">
        <p>Error 404</p>
        <h1>Page not found</h1>
        <p>The page you asked for doesn&apos;t exist.</p>
        <p>
          <a href={home}>Go to the homepage</a>
        </p>
      </main>
    </>
  );
}

