"use client";

import { useEffect } from "react";

export function RouteErrorFallback({ error, reset, area }: {
  error: Error & { digest?: string };
  reset: () => void;
  area: string;
}) {
  useEffect(() => {
    void fetch("/api/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: `next.route-error:${area}`,
        severity: "error",
        message: error.message || "A route rendering error occurred.",
        stack: error.stack || "",
        route: window.location.pathname,
        metadata: { digest: error.digest || "", area },
      }),
      keepalive: true,
    }).catch(() => undefined);
  }, [error, area]);

  return (
    <section role="alert" style={{ maxWidth: 680, margin: "8vh auto", padding: 28, border: "1px solid var(--border, #343944)", borderRadius: 18, background: "var(--card, rgba(20,24,32,.8))" }}>
      <p className="eyebrow">PHOENIX RP / ERROR</p>
      <h1 className="page-title">This page hit a problem.</h1>
      <p className="page-lead">The issue was reported automatically. Try loading this page again.</p>
      {error.digest ? <p className="panel-muted">Reference: {error.digest}</p> : null}
      <button className="button button-primary" type="button" onClick={() => reset()}>Try again</button>
    </section>
  );
}
