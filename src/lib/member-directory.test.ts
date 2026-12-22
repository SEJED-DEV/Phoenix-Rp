import { describe, expect, it, vi } from "vitest";
import { persistDiscordMemberPage, retryDirectoryRead } from "@/lib/member-directory";

describe("retryDirectoryRead", () => {
  it("retries a transient fetch failure and returns the successful result", async () => {
    const operation = vi.fn()
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce({ data: [{ discord_id: "123" }], error: null });

    await expect(retryDirectoryRead(operation)).resolves.toEqual({
      data: [{ discord_id: "123" }],
      error: null,
    });
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it("retries recognized transient socket failures", async () => {
    const networkError = Object.assign(new Error("socket hang up"), { code: "ECONNRESET" });
    const operation = vi.fn()
      .mockRejectedValueOnce(networkError)
      .mockResolvedValueOnce("recovered");

    await expect(retryDirectoryRead(operation)).resolves.toBe("recovered");
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it("does not retry structured Supabase errors returned as query results", async () => {
    const result = { data: null, error: { message: "permission denied" } };
    const operation = vi.fn().mockResolvedValue(result);

    await expect(retryDirectoryRead(operation)).resolves.toBe(result);
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it("stops after three attempts and preserves the final network error", async () => {
    const failure = new TypeError("fetch failed");
    const operation = vi.fn().mockRejectedValue(failure);

    await expect(retryDirectoryRead(operation)).rejects.toBe(failure);
    expect(operation).toHaveBeenCalledTimes(3);
  });

  it("does not retry non-network exceptions", async () => {
    const failure = new Error("unexpected application failure");
    const operation = vi.fn().mockRejectedValue(failure);

    await expect(retryDirectoryRead(operation)).rejects.toBe(failure);
    expect(operation).toHaveBeenCalledTimes(1);
  });
});


describe("persistDiscordMemberPage", () => {
  const member = {
    id: "123456789012345678",
    username: "member",
    displayName: "Member",
    avatar: "avatar-hash",
    roleIds: ["234567890123456789"],
  };
  const scanId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

  it("sends the complete page and scan ID to the atomic database procedure", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: 1, error: null });
    await expect(persistDiscordMemberPage({ rpc } as never, [member], scanId)).resolves.toBe(1);
    expect(rpc).toHaveBeenCalledWith("apply_discord_member_page", { p_scan_id: scanId, p_members: [member] });
  });

  it("surfaces database transaction failures with a distinct stage", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: { message: "connection lost" } });
    await expect(persistDiscordMemberPage({ rpc } as never, [member], scanId))
      .rejects.toThrow("directory_page_transaction: connection lost");
  });

  it("rejects an unexpected transaction row count", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: 0, error: null });
    await expect(persistDiscordMemberPage({ rpc } as never, [member], scanId))
      .rejects.toThrow("unexpected member count");
  });

  it("does not call the database for an empty page", async () => {
    const rpc = vi.fn();
    await expect(persistDiscordMemberPage({ rpc } as never, [], scanId)).resolves.toBe(0);
    expect(rpc).not.toHaveBeenCalled();
  });
});
