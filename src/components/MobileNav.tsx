"use client";

import Link from "next/link";
import { useRef } from "react";

/**
 * Compact mobile navigation. Uses a native <details> disclosure (no JS needed
 * to open), and closes itself after a link is chosen.
 */
export function MobileNav() {
  const ref = useRef<HTMLDetailsElement>(null);

  const close = () => {
    if (ref.current) ref.current.open = false;
  };

  return (
    <details className="nav-mobile" ref={ref}>
      <summary aria-label="Open menu">
        <span aria-hidden="true" />
        <span aria-hidden="true" />
        <span aria-hidden="true" />
      </summary>
      <div className="nav-mobile-panel" onClick={close}>
        <Link href="/#about">About</Link>
        <Link href="/#city">The city</Link>
        <Link href="/#join">Join</Link>
        <Link href="/docs">Docs</Link>
        <Link href="/changelog">Changelog</Link>
        <a
          className="btn btn-primary"
          href="https://discord.gg/XWTehUwsNb"
          target="_blank"
          rel="noopener noreferrer"
        >
          Join Discord
        </a>
      </div>
    </details>
  );
}
