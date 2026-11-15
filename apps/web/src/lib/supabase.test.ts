import { describe, expect, it } from "vitest";
import { buildRecipeImageProxyUrl, readSupabaseConfig, resolveRecipeImageUrl } from "./supabase";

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

  it("builds an encoded recipe image proxy URL", () => {
    expect(
      buildRecipeImageProxyUrl(
        "https://cp1.douguo.net/upload/caiku/example.jpg",
        "http://127.0.0.1:54321/",
      ),
    ).toBe(
      "http://127.0.0.1:54321/functions/v1/recipe-image?source=https%3A%2F%2Fcp1.douguo.net%2Fupload%2Fcaiku%2Fexample.jpg",
    );
  });

  it("loads douguo images directly over HTTP during local development", () => {
    expect(
      resolveRecipeImageUrl("https://cp1.douguo.net/upload/caiku/example.jpg", {
        location: { protocol: "http:", hostname: "127.0.0.1" },
        development: true,
      }),
    ).toBe("http://cp1.douguo.net/upload/caiku/example.jpg");
  });

  it("keeps non-local and HTTPS pages on the image proxy path", () => {
    expect(
      resolveRecipeImageUrl("https://cp1.douguo.net/upload/caiku/example.jpg", {
        location: { protocol: "https:", hostname: "cook.example.com" },
        development: true,
        supabaseUrl: "https://project.supabase.co",
      }),
    ).toBe(
      "https://project.supabase.co/functions/v1/recipe-image?source=https%3A%2F%2Fcp1.douguo.net%2Fupload%2Fcaiku%2Fexample.jpg",
    );
  });
});
