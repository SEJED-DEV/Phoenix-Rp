"use client";

import { useEffect } from "react";

type Diagnostic = {
  source: string;
  severity?: "warning" | "error" | "fatal";
  message: string;
  stack?: string;
  route: string;
  metadata?: Record<string, unknown>;
};

function browserContext(): Record<string, unknown> {
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return {
    locale: navigator.language || null,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || null,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    screen: { width: window.screen.width, height: window.screen.height },
    devicePixelRatio: window.devicePixelRatio || 1,
    online: navigator.onLine,
    visibility: document.visibilityState,
    serviceWorker: {
      supported: "serviceWorker" in navigator,
      controlled: Boolean(navigator.serviceWorker?.controller),
    },
    navigationType: navigation?.type || "unknown",
  };
};

export function ClientErrorMonitor() {
  useEffect(() => {
    const reported = new Map<string, number>();
    let active = true;

    const send = (diagnostic: Diagnostic) => {
      if (!active || !diagnostic.message) return;
      const key = [diagnostic.source, diagnostic.message, diagnostic.route].join("|").slice(0, 1000);
      const now = Date.now();
      if (now - (reported.get(key) ?? 0) < 10000) return;
      reported.set(key, now);
      for (const [entry, timestamp] of reported) if (now - timestamp > 60000) reported.delete(entry);

      const payload = JSON.stringify({
        ...diagnostic,
        metadata: { ...(diagnostic.metadata ?? {}), browser: browserContext() },
        message: diagnostic.message.slice(0, 4000),
        stack: diagnostic.stack?.slice(0, 10000),
      });
      try {
        if (navigator.sendBeacon) {
          const accepted = navigator.sendBeacon("/api/errors", new Blob([payload], { type: "application/json" }));
          if (accepted) return;
        }
      } catch { /* Fall through to fetch. */ }
      void originalFetch("/api/errors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => undefined);
    };

    const onError = (event: ErrorEvent) => {
      send({
        source: "window.error",
        severity: "error",
        message: event.message || "Uncaught browser error",
        stack: event.error instanceof Error ? event.error.stack : "",
        route: window.location.pathname,
        metadata: { filename: event.filename, line: event.lineno, column: event.colno },
      });
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      send({
        source: "unhandledrejection",
        severity: "error",
        message: reason instanceof Error ? reason.message : String(reason ?? "Unhandled promise rejection"),
        stack: reason instanceof Error ? reason.stack : "",
        route: window.location.pathname,
      });
    };

    const originalFetch = window.fetch.bind(window);
    const monitoredFetch: typeof window.fetch = async (...args) => {
      const response = await originalFetch(...args);
      try {
        const requestUrl = args[0] instanceof Request ? args[0].url : String(args[0]);
        const parsed = new URL(requestUrl, window.location.origin);
        if (parsed.origin === window.location.origin && parsed.pathname.startsWith("/api/") &&
          parsed.pathname !== "/api/errors" && response.status >= 500) {
          const method = args[1]?.method || (args[0] instanceof Request ? args[0].method : "GET");
          let action: string | undefined;
          let targetDiscordId: string | undefined;
          let roleId: string | undefined;
          if (parsed.pathname === "/api/staff/members" && method.toUpperCase() === "POST") {
            try {
              const body = typeof args[1]?.body === "string" ? JSON.parse(args[1].body) as { action?: unknown } : null;
              if (body?.action === "scan_start" || body?.action === "scan_page" || body?.action === "scan_complete" || body?.action === "scan_abort") action = body.action;
            } catch { /* Only whitelisted operation names are attached to diagnostics. */ }
          }
          if (parsed.pathname === "/api/staff/members" && method.toUpperCase() === "PATCH") {
            try {
              const body = typeof args[1]?.body === "string" ? JSON.parse(args[1].body) as { action?: unknown; discordId?: unknown; roleId?: unknown } : null;
              if (body?.action === "assign" || body?.action === "remove") action = body.action;
              if (typeof body?.discordId === "string" && /^\\d{15,22}$/.test(body.discordId)) targetDiscordId = body.discordId;
              if (typeof body?.roleId === "string" && /^[0-9a-f-]{36}$/i.test(body.roleId)) roleId = body.roleId;
            } catch { /* Request bodies are never copied into diagnostics. */ }
          }
          let responseDetails: Record<string, unknown> = {};
          try {
            const text = await response.clone().text();
            if (text.length <= 4000) {
              const parsedBody = JSON.parse(text) as Record<string, unknown>;
              responseDetails = {
                responseError: typeof parsedBody.error === "string" ? parsedBody.error : undefined,
                incidentId: typeof parsedBody.incidentId === "string" ? parsedBody.incidentId : undefined,
                discordStatus: typeof parsedBody.discordStatus === "number" ? parsedBody.discordStatus : undefined,
              };
            } else responseDetails = { responseBodyTruncated: true };
          } catch { responseDetails = { responseBodyAvailable: false }; }
          send({
            source: "api.response",
            severity: response.status >= 500 ? "error" : "warning",
            message: `API request failed with HTTP ${response.status}`,
            route: window.location.pathname,
            metadata: { endpoint: parsed.pathname, status: response.status, method, ...(action ? { action } : {}), ...(targetDiscordId ? { targetDiscordId } : {}), ...(roleId ? { roleId } : {}), ...responseDetails },
          });
        }
      } catch { /* Monitoring must not interfere with the request. */ }
      return response;
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    window.fetch = monitoredFetch;
    return () => {
      active = false;
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      window.fetch = originalFetch;
    };
  }, []);

  return null;
}
