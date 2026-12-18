export async function clientLog(action: string, details?: Record<string, unknown>) {
  try {
    await fetch("/api/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, details: details ?? {}, page: typeof window !== "undefined" ? window.location.pathname : "" }),
      keepalive: true,
    });
  } catch {
    // ignore
  }
}
