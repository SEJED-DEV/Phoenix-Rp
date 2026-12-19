import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DiscordSettingsManager } from "@/components/DiscordSettingsManager";

describe("DiscordSettingsManager", () => {
  it("shows connection status without exposing credentials", () => {
    render(
      <DiscordSettingsManager
        status={{
          configured: true,
          botConfigured: true,
          guildConfigured: true,
          botUsername: "Phoenix Bot",
          guildName: "Phoenix RP",
          error: null,
        }}
      />
    );

    expect(screen.getByText("Phoenix Bot")).toBeInTheDocument();
    expect(screen.getByText("Phoenix RP")).toBeInTheDocument();
    expect(screen.getByText(/connected/i)).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("DISCORD_BOT_TOKEN");
  });
});
