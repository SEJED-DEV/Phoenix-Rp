"use client";

export type DiscordStatus = {
  configured: boolean;
  botConfigured: boolean;
  guildConfigured: boolean;
  botUsername: string;
  guildName: string;
  error: string | null;
};

export function DiscordSettingsManager({ status }: { status: DiscordStatus }) {
  const connected = status.configured && status.botConfigured && status.guildConfigured;

  return (
    <section className="card cc-panel">
      <p className="section-kicker">Discord bot</p>
      <h2 className="card-title" style={{ marginTop: 8 }}>Connection</h2>
      <p className="panel-muted" style={{ marginTop: 8 }}>
        {connected ? "Connected to Discord." : "Discord bot access is not connected yet."}
      </p>

      <p className="panel-muted" style={{ marginTop: 16 }}>Bot: <strong>{status.botUsername || "Not connected"}</strong></p>
      <p className="panel-muted">Server: <strong>{status.guildName || "Not connected"}</strong></p>

      {status.error ? <p className="panel-muted" style={{ marginTop: 12 }}>{status.error}</p> : null}
      <p className="panel-muted" style={{ marginTop: 12 }}>
        Bot token and guild ID are read from the server environment. They are never shown here.
      </p>
    </section>
  );
}
