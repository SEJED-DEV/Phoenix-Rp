"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useNotifications } from "@/lib/use-notifications";
import { clientLog } from "@/lib/client-log";

export function NotificationBell({ enabled, tone = "default" }: { enabled: boolean; tone?: "default" | "mobile" }) {
  const { items, unreadCount, loading, refresh, markRead, markAllRead } = useNotifications(enabled);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div className={"notif-wrap " + (tone === "mobile" ? "notif-wrap-mobile" : "")} ref={ref}>
      <button
        type="button"
        className={tone === "mobile" ? "mobile-icon-btn" : "icon-btn"}
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => { const next = !open; setOpen(next); if (next) void refresh(); }}
      >
        <BellIcon />
        {unreadCount > 0 && <span className="notif-badge" aria-hidden="true">{unreadCount > 9 ? "9+" : unreadCount}</span>}
      </button>
      {open && (
        <div className={"notif-panel " + (tone === "mobile" ? "notif-panel-mobile" : "")} role="menu" aria-label="Notifications">
          <div className="notif-head">
            <span className="notif-title">Notifications</span>
            {items.length > 0 && (
              <button type="button" className="notif-action" onClick={() => { void clientLog("notifications.read_all.click"); void markAllRead(); }}>Mark all read</button>
            )}
          </div>
          <div className="notif-list">
            {loading && items.length === 0 ? (
              <div className="notif-empty"><span className="notif-empty-text">Loading...</span></div>
            ) : items.length === 0 ? (
              <div className="notif-empty">
                <span className="notif-empty-icon" aria-hidden="true"><InboxIcon /></span>
                <span className="notif-empty-title">No notifications yet</span>
                <span className="notif-empty-text">When something happens, it will show up here.</span>
              </div>
            ) : (
              items.map((n) => {
                const inner = (
                  <>
                    <span className="notif-item-title">{n.title}</span>
                    {n.body ? <span className="notif-item-body">{n.body}</span> : null}
                    <span className="notif-item-meta">{new Date(n.created_at).toLocaleString()}</span>
                  </>
                );
                return n.link ? (
                  <Link key={n.id} href={n.link} className={"notif-item " + (!n.read_at ? "is-unread" : "")} onClick={() => { void markRead(n.id); setOpen(false); }}>
                    {inner}
                  </Link>
                ) : (
                  <button key={n.id} type="button" className={"notif-item notif-item-btn " + (!n.read_at ? "is-unread" : "")} onClick={() => { void clientLog("notifications.read.click", { id: n.id }); void markRead(n.id); }}>
                    {inner}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="18" height="18" aria-hidden="true">
      <path d="M12 3a5 5 0 0 0-5 5v2.6c0 .73-.24 1.44-.67 2.02L5 14.5h14l-1.33-1.88a3.4 3.4 0 0 1-.67-2.02V8a5 5 0 0 0-5-5Z" />
      <path d="M9 17a3 3 0 0 0 6 0" />
    </svg>
  );
}

function InboxIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="28" height="28" aria-hidden="true">
      <path d="M3.5 6.5A2.5 2.5 0 0 1 6 4h12a2.5 2.5 0 0 1 2.5 2.5V17A2.5 2.5 0 0 1 18 19.5H6A2.5 2.5 0 0 1 3.5 17V6.5Z" />
      <path d="M3.5 13H8l1.2 2.2c.26.48.77.8 1.33.8h2.94c.56 0 1.07-.32 1.33-.8L16 13h4.5" />
    </svg>
  );
}
