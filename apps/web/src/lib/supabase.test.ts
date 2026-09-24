import { describe, expect, it } from "vitest";
import { readSupabaseConfig } from "./supabase";

describe("readSupabaseConfig", () => {
  it("returns null when either public setting is missing", () => {
    expect(readSupabaseConfig({})).toBeNull();
    expect(readSupabaseConfig({ VITE_SUPABASE_URL: "http://127.0.0.1:54321" })).toBeNull();
  });

  it("trims and returns a complete public configuration", () => {
    expect(
      readSupabaseConfig({
        VITE_SUPABASE_URL: " http://127.0.0.1:54321 ",
        VITE_SUPABASE_ANON_KEY: " local-anon-key ",
      }),
    ).toEqual({
      url: "http://127.0.0.1:54321",
      anonKey: "local-anon-key",
    });
  });
});
