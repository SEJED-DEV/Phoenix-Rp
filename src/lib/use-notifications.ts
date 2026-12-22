"use client";

import { useCallback, useEffect, useState } from "react";

export type NotificationItem = {
  id: string;
  title: string;
  body: string;
  link: string;
  kind: string;
  read_at: string | null;
  created_at: string;
};

async function loadNotifications(): Promise<{ items: NotificationItem[]; unreadCount: number } | null> {
  const res = await fetch("/api/notifications", { cache: "no-store", credentials: "same-origin" });
  if (!res.ok) return null;
  const data = (await res.json()) as { items?: NotificationItem[]; unreadCount?: number };
  const items = data.items ?? [];
  return { items, unreadCount: data.unreadCount ?? items.filter((i) => !i.read_at).length };
}

export function useNotifications(enabled: boolean) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const data = await loadNotifications();
      if (!data) return;
      setItems(data.items);
      setUnreadCount(data.unreadCount);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void (async () => {
      const data = await loadNotifications();
      if (cancelled || !data) return;
      setItems(data.items);
      setUnreadCount(data.unreadCount);
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  // Keep the notification bell current while a member has the site open.
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => { void refresh(); }, 30000);
    return () => window.clearInterval(timer);
  }, [enabled, refresh]);

  const markRead = useCallback(async (id: string) => {
    await fetch("/api/notifications/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read_at: n.read_at ?? new Date().toISOString() } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  }, []);

  const markAllRead = useCallback(async () => {
    await fetch("/api/notifications/read-all", { method: "POST" });
    setItems((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })));
    setUnreadCount(0);
  }, []);

  const visible = enabled ? items : [];
  const visibleUnread = enabled ? unreadCount : 0;
  return { items: visible, unreadCount: visibleUnread, loading: enabled && loading, refresh, markRead, markAllRead };
}
