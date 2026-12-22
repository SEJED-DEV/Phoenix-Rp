"use client";

import { useState } from "react";

export function CopyDeploymentLogsButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setError("");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError("Clipboard access was blocked by this browser.");
      setCopied(false);
    }
  }

  return (
    <div className="deployment-log-actions">
      <button type="button" className="btn btn-secondary btn-small" onClick={() => void copy()}>
        {copied ? "Copied logs" : "Copy logs"}
      </button>
      {error ? <span role="status">{error}</span> : null}
    </div>
  );
}
