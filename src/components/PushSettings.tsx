"use client";

import { useEffect, useState } from "react";
import { clientLog } from "@/lib/client-log";

function decodeVapidKey(value: string) {
  const normalized = value.trim().replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (normalized.length % 4)) % 4);
  const raw = atob(normalized + padding);
  const bytes = Uint8Array.from(raw, (character) => character.charCodeAt(0));
  if (bytes.length !== 65 || bytes[0] !== 4) {
    throw new Error("The site's push key is invalid. Please contact the Phoenix RP team.");
  }
  return bytes;
}

function sameKey(left: ArrayBuffer | null, right: Uint8Array) {
  if (!left) return false;
  const current = new Uint8Array(left);
  return current.length === right.length && current.every((value, index) => value === right[index]);
}

function friendlyPushError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (/push service|registration failed/i.test(message)) {
    return "Your browser could not reach its push-notification service. Phoenix RP's in-site notifications will still work. Check that browser notifications are allowed by your device, temporarily disable VPN or network filtering, then try again or use another supported browser.";
  }
  if (/applicationServerKey|invalid.*key|vapid/i.test(message)) {
    return "The site's push configuration was rejected. The Phoenix RP team needs to verify its VAPID configuration.";
  }
  if (/secure context|https/i.test(message)) {
    return "Push notifications require a secure HTTPS connection. Open Phoenix RP using its official HTTPS address.";
  }
  return "We couldn't enable notifications on this device. Your in-site notification inbox will continue to work.";
}

export function PushSettings({ vapidPublicKey }: { vapidPublicKey: string }) {
  const supported = typeof window !== "undefined"
    && window.isSecureContext
    && "serviceWorker" in navigator
    && "PushManager" in window
    && "Notification" in window;
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    supported ? Notification.permission : "unsupported",
  );
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!supported) return;
    let cancelled = false;
    void (async () => {
      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        if (!cancelled) setSubscribed(!!subscription);
      } catch (error) {
        void clientLog("push.status.error", { message: error instanceof Error ? error.message : String(error) });
      }
    })();
    return () => { cancelled = true; };
  }, [supported]);

  async function enable() {
    void clientLog("push.enable.click", { supported, hasVapid: !!vapidPublicKey });
    if (!supported) {
      setMsg("This browser or device does not support web push. You can still receive notifications inside Phoenix RP.");
      return;
    }
    if (!vapidPublicKey) {
      setMsg("Device notifications are not configured on the server yet. In-site notifications remain available.");
      return;
    }

    setBusy(true);
    setMsg(null);
    try {
      const applicationServerKey = decodeVapidKey(vapidPublicKey);
      const permissionResult = await Notification.requestPermission();
      setPermission(permissionResult);
      void clientLog("push.permission.result", { permission: permissionResult });
      if (permissionResult !== "granted") {
        setMsg(permissionResult === "denied"
          ? "Notifications are blocked in your browser settings. Allow them for Phoenix RP, then try again."
          : "Notification permission was not granted. You can enable it later in your browser settings.");
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      });
      await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();

      // A subscription created with an older VAPID key cannot be reused.
      if (subscription && !sameKey(subscription.options.applicationServerKey, applicationServerKey)) {
        await subscription.unsubscribe().catch(() => false);
        subscription = null;
      }

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });
      }

      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(subscription.toJSON()),
      });
      const data = await response.json().catch(() => ({} as { error?: string }));
      if (!response.ok) {
        void clientLog("push.subscribe.failed", { status: response.status, error: data?.error });
        setMsg(data.error === "db_not_configured"
          ? "The notification database is not ready. Please contact the Phoenix RP team."
          : "The device subscription could not be saved. Please try again later.");
        return;
      }

      setSubscribed(true);
      setMsg("You're all set! Phoenix RP can now send notifications to this device.");
      void clientLog("push.subscribe.success");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      void clientLog("push.enable.error", { message, name: error instanceof Error ? error.name : undefined });
      setMsg(friendlyPushError(error));
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    void clientLog("push.disable.click");
    setBusy(true);
    setMsg(null);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        const response = await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        if (!response.ok) throw new Error("Could not update your notification settings.");
        await subscription.unsubscribe();
      }
      setSubscribed(false);
      setMsg("Notifications are turned off for this device.");
      void clientLog("push.disable.success");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      void clientLog("push.disable.error", { message });
      setMsg("We couldn't turn off device notifications. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function testPush() {
    setBusy(true);
    setMsg(null);
    try {
      const response = await fetch("/api/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          title: "Phoenix RP",
          body: "Your device notifications are working. See you in the city!",
          url: "/profile",
        }),
      });
      const data = await response.json().catch(() => ({} as { error?: string; sent?: number }));
      if (!response.ok) {
        setMsg(data.error === "push_not_configured"
          ? "Device notifications are not configured on the server yet."
          : "We couldn't send a test notification. Please try again later.");
        return;
      }
      setMsg(data.sent ? "Test sent! Check your device notifications." : "No active device subscription was found for this account.");
    } catch {
      setMsg("The test notification could not be sent. Please try again later.");
    } finally {
      setBusy(false);
    }
  }

  if (!supported) {
    return <div className="profile-push-unavailable">This browser or device does not support web push. You can still see announcements in the Phoenix RP notification inbox.</div>;
  }

  return (
    <div className="profile-push-settings">
      <div className="profile-push-state">
        <span className={subscribed ? "profile-push-dot is-on" : "profile-push-dot"} />
        <span><strong>{subscribed ? "This device is connected" : "This device is not connected"}</strong><small>Browser permission: {permission}</small></span>
      </div>
      <div className="profile-push-actions">
        {!subscribed
          ? <button type="button" className="btn btn-primary btn-small" onClick={() => void enable()} disabled={busy}>{busy ? "Connecting…" : "Enable device notifications"}</button>
          : <button type="button" className="btn btn-ghost btn-small" onClick={() => void disable()} disabled={busy}>{busy ? "Updating…" : "Turn off on this device"}</button>}
        <button type="button" className="btn btn-ghost btn-small" onClick={() => void testPush()} disabled={busy || !subscribed}>Send test</button>
      </div>
      {msg ? <p className="profile-push-message" role="status">{msg}</p> : null}
      <p className="profile-push-footnote">You can manage each device separately. Important announcements also remain available in your in-site notification inbox.</p>
    </div>
  );
}
