import { describe, expect, it, vi } from "vitest";
import { retryDirectoryRead } from "@/lib/member-directory";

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
