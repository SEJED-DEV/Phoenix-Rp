"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSiteConfig } from "./SiteConfigProvider";

const MENU_WIDTH = 228;
const MENU_HEIGHT = 322;

type Point = { x: number; y: number };

/**
 * Replaces the browser context menu on fine pointers with a compact
 * site menu (portal-free, positioned fixed). Text inputs keep the native
 * menu so copy/paste still works.
 */
export function ContextMenu() {
  const site = useSiteConfig();
  const [open, setOpen] = useState(false);
  const [point, setPoint] = useState<Point>({ x: 0, y: 0 });
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    setCopied(false);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const onContextMenu = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element) {
        const native = target.closest(
          "input, textarea, select, [contenteditable='true'], [data-native-menu]"
        );
        if (native) return;
      }

      event.preventDefault();

      const x = Math.min(event.clientX, window.innerWidth - MENU_WIDTH - 8);
      const y =
        event.clientY + MENU_HEIGHT > window.innerHeight
          ? Math.max(8, window.innerHeight - MENU_HEIGHT - 8)
          : event.clientY;

      setPoint({ x: Math.max(8, x), y: Math.max(8, y) });
      setCopied(false);
      setOpen(true);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) close();
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);

    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, [close]);

  useEffect(() => {
    if (!open) return;
    const first = menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]');
    first?.focus({ preventScroll: true });
  }, [open]);

  const onMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []
    );
    if (items.length === 0) return;
    event.preventDefault();
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next =
      event.key === "ArrowDown"
        ? items[(index + 1) % items.length]
        : items[(index - 1 + items.length) % items.length];
    next.focus();
  };

  const copyConnect = async () => {
    try {
      await navigator.clipboard.writeText(site.connectCode);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (!open) return null;

  return (
    <div
      ref={menuRef}
      className="context-menu"
      style={{ left: point.x, top: point.y }}
      role="menu"
      aria-label={site.uiLabels.quickMenu}
      onKeyDown={onMenuKeyDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      <p className="context-menu-head">{site.siteShortName}</p>

      <Link className="context-menu-item" role="menuitem" href="/" onClick={close}>
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <path d="M2.5 8 8 3l5.5 5M4 7v6h8V7" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {site.uiLabels.home}
      </Link>

      <Link className="context-menu-item" role="menuitem" href="/#city" onClick={close}>
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <path d="M3 13V6l5-3 5 3v7M6.5 13V9h3v4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {site.uiLabels.city}
      </Link>

      <Link className="context-menu-item" role="menuitem" href="/docs" onClick={close}>
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <path d="M4 2.5h5l3 3v8H4zM9 2.5v3h3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {site.uiLabels.docs}
      </Link>

      <div className="context-menu-sep" role="separator" />

      <a
        className="context-menu-item"
        role="menuitem"
        href={site.discordUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={close}
      >
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <path d="M13 3.6A11 11 0 0 0 10.5 3l-.4.8a9 9 0 0 0-4.2 0L5.5 3A11 11 0 0 0 3 3.6C1.6 5.8 1.2 8 1.4 10.2A11 11 0 0 0 4.7 12l.7-1a7 7 0 0 1-1.2-.6l.3-.2a8 8 0 0 0 7 0l.3.2a7 7 0 0 1-1.2.6l.7 1a11 11 0 0 0 3.3-1.8c.3-2.6-.4-4.8-1.6-6.6ZM6 9c-.5 0-.9-.5-.9-1s.4-1 .9-1 .9.5.9 1-.4 1-.9 1Zm4 0c-.5 0-.9-.5-.9-1s.4-1 .9-1 .9.5.9 1-.4 1-.9 1Z" fill="currentColor" />
        </svg>
        {site.uiLabels.joinDiscord}
      </a>

      <button className="context-menu-item" type="button" role="menuitem" onClick={copyConnect}>
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <rect x="5.5" y="2.5" width="8" height="8" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M10.5 10.5v1.6c0 .9-.7 1.6-1.6 1.6H4.6c-.9 0-1.6-.7-1.6-1.6V7.8c0-.9.7-1.6 1.6-1.6h1.2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        {copied ? site.uiLabels.connectCodeCopied : site.uiLabels.copyConnectCode}
      </button>

      <div className="context-menu-sep" role="separator" />

      <button
        className="context-menu-item"
        type="button"
        role="menuitem"
        onClick={() => {
          close();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      >
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {site.uiLabels.backToTop}
      </button>
    </div>
  );
}
