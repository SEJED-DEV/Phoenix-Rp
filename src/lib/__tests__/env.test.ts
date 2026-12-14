import { afterEach, describe, expect, it } from "vitest";
import { getSupabaseEnv, hasSupabaseEnv } from "@/lib/supabase/env";

const ORIGINAL = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL };
});

describe("getSupabaseEnv", () => {
  it("returns null when missing", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    expect(getSupabaseEnv()).toBeNull();
    expect(hasSupabaseEnv()).toBe(false);
  });

  it("returns null for placeholder values", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "your-supabase-project-url";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "your-supabase-anon-key";
    expect(getSupabaseEnv()).toBeNull();
  });

  it("returns null for invalid url", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "not-a-url";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "abc";
    expect(getSupabaseEnv()).toBeNull();
  });

  it("returns env when valid", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
    expect(getSupabaseEnv()).toEqual({
      url: "https://example.supabase.co",
      key: "anon-key",
    });
  });
});
