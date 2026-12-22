"use client";

import { useEffect, useState } from "react";
import { clientLog } from "@/lib/client-log";

const DISMISS_KEY = "phoenix_pwa_prompt_dismissed_at";
const DAY = 24 * 60 * 60 * 1000;

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

function isStandalone() {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

export function PwaClient() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    // A public page visit can safely trigger the throttled release announcer.
    // This does not expose private inbox data or perform any deployment action.
    void fetch("/api/notifications", {
      cache: "no-store",
      credentials: "same-origin",
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
    void navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    }).then(() => {
      void clientLog("pwa.service_worker.ready");
    }).catch((error: unknown) => {
      void clientLog("pwa.service_worker.error", {
        message: error instanceof Error ? error.message : String(error),
      });
    });
  }, []);

  useEffect(() => {
    if (isStandalone()) return;
    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || "0");
    if (dismissedAt && Date.now() - dismissedAt < DAY) return;

    const onBefore = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setShow(true);
      void clientLog("pwa.install.prompt_shown");
    };
    const onInstalled = () => {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + 3650 * DAY));
      setShow(false);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onBefore);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBefore);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!show || !deferred) return null;

  return (
    <div className="pwa-prompt" role="dialog" aria-label="Install app">
      <div className="pwa-prompt-main">
        <div className="pwa-prompt-title">Install Phoenix RP</div>
        <div className="pwa-prompt-text">Get faster access and app-like notifications on your device.</div>
      </div>
      <div className="pwa-prompt-actions">
        <button
          type="button"
          className="btn btn-primary btn-small"
          onClick={async () => {
            void clientLog("pwa.install.accept_click");
            try {
              await deferred.prompt();
              const choice = await deferred.userChoice;
              void clientLog("pwa.install.choice", { outcome: choice.outcome });
            } finally {
              setShow(false);
              setDeferred(null);
            }
          }}
        >
          Install
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-small"
          onClick={() => {
            void clientLog("pwa.install.dismiss");
            localStorage.setItem(DISMISS_KEY, String(Date.now()));
            setShow(false);
          }}
        >
          Not now
        </button>
      </div>
    </div>
  );
}
