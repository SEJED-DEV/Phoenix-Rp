"use client";

import { useEffect, useState } from "react";
import { clientLog } from "@/lib/client-log";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export function PushSettings({ vapidPublicKey }: { vapidPublicKey: string }) {
  const supported = typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(supported ? Notification.permission : "unsupported");
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!supported) return;
    let cancelled = false;
    void (async () => {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (!cancelled) setSubscribed(!!sub);
    })();
    return () => { cancelled = true; };
  }, [supported]);

  async function enable() {
    void clientLog("push.enable.click", { supported, hasVapid: !!vapidPublicKey });
    if (!vapidPublicKey) { setMsg("Push is not configured on the server yet (missing VAPID key)."); return; }
    setBusy(true); setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      void clientLog("push.permission.result", { permission: perm });
      if (perm !== "granted") { setMsg("Notification permission was not granted."); return; }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      // If an old/broken subscription exists, reset it and retry once.
      if (sub) {
        try {
          const existing = sub.toJSON() as { keys?: { p256dh?: string; auth?: string } };
          if (!existing?.keys?.p256dh || !existing?.keys?.auth) {
            await sub.unsubscribe().catch(() => {});
            sub = null;
          }
        } catch {}
      }
      if (!sub) {
        try {
          sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) });
        } catch (e) {
          // retry once after clearing stale subscription
          const stale = await reg.pushManager.getSubscription().catch(() => null);
          if (stale) await stale.unsubscribe().catch(() => {});
          sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) });
          void clientLog("push.subscribe.retry_after_reset", { recovered: true });
          if (!sub) throw e;
        }
      }
      const res = await fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sub.toJSON()) });
      const data = await res.json().catch(() => ({} as { error?: string }));
      if (!res.ok) {
        void clientLog("push.subscribe.failed", { status: res.status, error: data?.error });
        setMsg(data?.error === "db_not_configured" ? "Server database is not configured for push yet (missing SUPABASE_SERVICE_ROLE_KEY / migration)." : `Could not enable push notifications (${data?.error || "server_error"}).`);
        return;
      }
      setSubscribed(true);
      setMsg("Push notifications enabled on this device.");
      void clientLog("push.subscribe.success");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      void clientLog("push.enable.error", { message, name: err instanceof Error ? err.name : undefined });
      const hint = /push service/i.test(message)
        ? " This is usually a browser/push-service issue (device/browser push service unavailable, blocked, or VAPID mismatch). Try Chrome/Edge on a supported device, disable VPN/ad-block for push, or reinstall the PWA."
        : "";
      setMsg(`Could not enable push notifications on this device. (${message})${hint}`);
    } finally { setBusy(false); }
  }

  async function disable() {
    void clientLog("push.disable.click");
    setBusy(true); setMsg(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setSubscribed(false);
      setMsg("Push notifications disabled on this device.");
      void clientLog("push.disable.success");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      void clientLog("push.disable.error", { message });
      setMsg(`Could not disable push notifications. (${message})`);
    } finally { setBusy(false); }
  }

  async function testPush() {
    void clientLog("push.test.click");
    setBusy(true); setMsg(null);
    try {
      const res = await fetch("/api/push/test", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "Phoenix RP", body: "Test notification from your profile.", url: "/profile" }) });
      const data = await res.json().catch(() => ({} as { error?: string; sent?: number }));
      if (!res.ok) {
        void clientLog("push.test.failed", { status: res.status, error: data?.error });
        setMsg(data?.error === "push_not_configured" ? "Push is not configured on the server yet." : data?.error === "db_not_configured" ? "Server database is not configured for push yet." : "Could not send test notification.");
        return;
      }
      void clientLog("push.test.result", { sent: data?.sent ?? 0 });
      setMsg(data?.sent ? "Test notification sent." : "No subscribed device found for this account.");
    } finally { setBusy(false); }
  }

  if (!supported) {
    return <p className="panel-muted">Push notifications are not supported on this browser/device.</p>;
  }

  return (
    <div>
      <div className="panel-muted" style={{ marginBottom: 12 }}>Permission: <strong style={{ color: "var(--ink)" }}>{permission}</strong> · Device subscription: <strong style={{ color: "var(--ink)" }}>{subscribed ? "enabled" : "not enabled"}</strong></div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {!subscribed ? (
          <button type="button" className="btn btn-primary btn-small" onClick={() => void enable()} disabled={busy}>{busy ? "Working..." : "Enable on this device"}</button>
        ) : (
          <button type="button" className="btn btn-ghost btn-small" onClick={() => void disable()} disabled={busy}>{busy ? "Working..." : "Disable on this device"}</button>
        )}
        <button type="button" className="btn btn-ghost btn-small" onClick={() => void testPush()} disabled={busy || !subscribed}>Send test</button>
      </div>
      {msg ? <p className="panel-muted" style={{ marginTop: 10 }}>{msg}</p> : null}
    </div>
  );
}
