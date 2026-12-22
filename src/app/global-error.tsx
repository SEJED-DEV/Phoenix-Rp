"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    const payload = JSON.stringify({
      source: "next.global-error",
      severity: "fatal",
      message: error.message || "The application encountered a rendering error.",
      stack: error.stack || "",
      route: window.location.pathname,
      metadata: { digest: error.digest || "" },
    });
    void fetch("/api/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => undefined);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", background: "#090b10", color: "#f5f6f8", fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", padding: 24 }}>
        <main style={{ width: "min(100%, 560px)", border: "1px solid #343944", borderRadius: 20, padding: 32, background: "#11151d" }}>
          <p style={{ color: "#f08a78", fontSize: 12, letterSpacing: ".16em", fontWeight: 700 }}>PHOENIX RP / SYSTEM ERROR</p>
          <h1 style={{ margin: "12px 0", fontSize: 30 }}>Something went wrong.</h1>
          <p style={{ color: "#aeb6c4", lineHeight: 1.7 }}>The error has been reported automatically. Please try the page again.</p>
          {error.digest ? <p style={{ color: "#778294", fontSize: 12 }}>Reference: {error.digest}</p> : null}
          <button onClick={() => reset()} style={{ marginTop: 16, border: 0, borderRadius: 10, padding: "12px 18px", background: "#e65d4e", color: "white", fontWeight: 700, cursor: "pointer" }}>Try again</button>
        </main>
      </body>
    </html>
  );
}
