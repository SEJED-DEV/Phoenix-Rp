import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "@/proxy";

describe("staff page proxy", () => {
  it("returns 404 for an unauthenticated staff page request", async () => {
    const request = new NextRequest("https://next.phoenixrp.online/staff/settings");
    const response = await proxy(request);

    expect(response.status).toBe(404);
  });

  it("returns 404 for a malformed session cookie", async () => {
    const request = new NextRequest("https://next.phoenixrp.online/staff/logs", {
      headers: { cookie: "phoenix_session=not-a-token" },
    });
    const response = await proxy(request);

    expect(response.status).toBe(404);
  });
});
