"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSiteConfig } from "./SiteConfigProvider";
import type { ContextMenuItem } from "@/lib/site-config";

const MENU_WIDTH = 228;
const ITEM_HEIGHT = 38;

type Point = { x: number; y: number };

/**
 * Replaces the browser context menu on fine pointers with owner-configured
 * site actions (portal-free, positioned fixed). Text inputs keep the native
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

  const items = site.contextMenuItems;
  const menuHeight = 90 + items.length * ITEM_HEIGHT;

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
        event.clientY + menuHeight > window.innerHeight
          ? Math.max(8, window.innerHeight - menuHeight - 8)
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
  }, [close, menuHeight]);

  useEffect(() => {
    if (!open) return;
    const first = menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]');
    first?.focus({ preventScroll: true });
  }, [open]);

  const onMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const elements = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []
    );
    if (elements.length === 0) return;
    event.preventDefault();
    const index = elements.indexOf(document.activeElement as HTMLElement);
    const next =
      event.key === "ArrowDown"
        ? elements[(index + 1) % elements.length]
        : elements[(index - 1 + elements.length) % elements.length];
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

  const runAction = (action: ContextMenuItem["action"]) => {
    close();
    if (action === "copy_connect") void copyConnect();
    if (action === "refresh") window.location.reload();
    if (action === "back") window.history.back();
    if (action === "scroll_top") window.scrollTo({ top: 0, behavior: "smooth" });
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

      {items.map((item) => (
        <ContextMenuRow
          key={item.id}
          item={item}
          copied={copied}
          copiedLabel={site.uiLabels.connectCodeCopied}
          onLinkClick={close}
          onAction={runAction}
        />
      ))}
    </div>
  );
}

function ContextMenuRow({
  item,
  copied,
  copiedLabel,
  onLinkClick,
  onAction,
}: {
  item: ContextMenuItem;
  copied: boolean;
  copiedLabel: string;
  onLinkClick: () => void;
  onAction: (action: ContextMenuItem["action"]) => void;
}) {
  const label = item.action === "copy_connect" && copied ? copiedLabel : item.label;

  if (item.action) {
    return (
      <button className="context-menu-item" type="button" role="menuitem" onClick={() => onAction(item.action)}>
        <MenuItemIcon action={item.action} />
        {label}
      </button>
    );
  }

  if (!item.href) return null;

  const content = <><MenuItemIcon /><>{label}</></>;

  if (item.external) {
    return (
      <a
        className="context-menu-item"
        role="menuitem"
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onLinkClick}
      >
        {content}
      </a>
    );
  }

  return (
    <Link className="context-menu-item" role="menuitem" href={item.href} onClick={onLinkClick}>
      {content}
    </Link>
  );
}

function MenuItemIcon({ action }: { action?: ContextMenuItem["action"] }) {
  if (action === "copy_connect") {
    return (
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
        <rect x="5.5" y="2.5" width="8" height="8" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M10.5 10.5v1.6c0 .9-.7 1.6-1.6 1.6H4.6c-.9 0-1.6-.7-1.6-1.6V7.8c0-.9.7-1.6 1.6-1.6h1.2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }

  if (action === "scroll_top" || action === "back") {
    return (
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
        <path d={action === "scroll_top" ? "M8 12.5v-9M4.5 7 8 3.5 11.5 7" : "M8 3.5v9M4.5 9 8 12.5 11.5 9"} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (action === "refresh") {
    return (
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
        <path d="M12.5 6A5 5 0 1 0 13 10" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M12.5 3v3H9.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
      <path d="M2.5 8 8 3l5.5 5M4 7v6h8V7" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
