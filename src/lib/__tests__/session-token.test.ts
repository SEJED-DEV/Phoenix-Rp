import { describe, expect, it } from "vitest";
import {
  createSessionToken,
  verifySessionToken,
} from "@/lib/session-token";

const secret = "unit-test-secret";

describe("session tokens", () => {
  it("verifies a token signed with the same secret", async () => {
    const token = await createSessionToken(
      { userId: "985444871722631199", username: "sejed.dev" },
      secret
    );

    const session = await verifySessionToken(token, secret);
    expect(session).toMatchObject({
      userId: "985444871722631199",
      username: "sejed.dev",
    });
  });

  it("rejects a token signed with a different secret", async () => {
    const token = await createSessionToken({ userId: "123" }, secret);
    expect(await verifySessionToken(token, "another-secret")).toBeNull();
  });

  it("rejects malformed tokens", async () => {
    expect(await verifySessionToken("not-a-token", secret)).toBeNull();
  });
});
