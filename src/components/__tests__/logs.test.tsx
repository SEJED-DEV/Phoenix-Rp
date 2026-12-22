import { describe, expect, it } from "vitest";
import { categoryForAction, filterLogRows, type LogRow } from "@/lib/logs";

const rows: LogRow[] = [
  { id: "1", action: "auth.login.success", username: "sejed.dev", discord_id: "985444871722631199", page: "/api/auth/callback", details: {}, user_agent: "Chrome", created_at: "2026-12-18T00:00:00Z" },
  { id: "2", action: "push.test.sent", username: "sejed.dev", discord_id: "985444871722631199", page: "/profile", details: { sent: 1 }, user_agent: "Chrome", created_at: "2026-12-18T00:01:00Z" },
  { id: "3", action: "staff.role.create", username: "sejed.dev", discord_id: "985444871722631199", page: "/staff/settings", details: { name: "Mod" }, user_agent: "Chrome", created_at: "2026-12-18T00:02:00Z" },
];

describe("categoryForAction", () => {
  it("groups log actions by their display category", () => {
    expect(categoryForAction("auth.login.success")).toBe("Sign-in & security");
    expect(categoryForAction("push.test.sent")).toBe("Push");
    expect(categoryForAction("staff.role.create")).toBe("Staff administration");
    expect(categoryForAction("header.account.toggle")).toBe("Account & navigation");
  });
});

describe("filterLogRows", () => {
  it("filters by search text and category", () => {
    expect(filterLogRows(rows, { q: "login", category: "Sign-in & security", action: "all", user: "all", from: "", to: "", sort: "newest" })).toHaveLength(1);
  });

  it("filters by date range and action", () => {
    expect(filterLogRows(rows, {
      q: "",
      category: "all",
      action: "push.test.sent",
      user: "all",
      from: "2026-12-18T00:01:00Z",
      to: "2026-12-18T00:02:00Z",
      sort: "newest",
    })).toHaveLength(1);
  });

  it("sorts newest first by default", () => {
    const sorted = filterLogRows(rows, { q: "", category: "all", action: "all", user: "all", from: "", to: "", sort: "newest" });
    expect(sorted[0].id).toBe("3");
  });
});
