import type { SupabaseClient } from "@supabase/supabase-js";

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

type SupabaseEnvironment = Pick<ImportMetaEnv, "VITE_SUPABASE_URL" | "VITE_SUPABASE_ANON_KEY">;

let browserClientPromise: Promise<SupabaseClient> | null = null;

export function readSupabaseConfig(environment: SupabaseEnvironment): SupabaseConfig | null {
  const url = environment.VITE_SUPABASE_URL?.trim();
  const anonKey = environment.VITE_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function getSupabaseConfig(): SupabaseConfig | null {
  return readSupabaseConfig(import.meta.env);
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function buildRecipeImageProxyUrl(sourceUrl: string, supabaseUrl: string) {
  return `${supabaseUrl.replace(/\/$/, "")}/functions/v1/recipe-image?source=${encodeURIComponent(
    sourceUrl,
  )}`;
}

export function getRecipeImageUrl(sourceUrl?: string) {
  if (!sourceUrl) return undefined;

  try {
    const host = new URL(sourceUrl).hostname;
    if (!host.endsWith(".douguo.net")) return sourceUrl;
  } catch {
    return sourceUrl;
  }

  const config = getSupabaseConfig();
  return config ? buildRecipeImageProxyUrl(sourceUrl, config.url) : sourceUrl;
}

export async function getSupabaseClient(): Promise<SupabaseClient> {
  const config = getSupabaseConfig();
  if (!config) {
    throw new Error(
      "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.",
    );
  }

  browserClientPromise ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(config.url, config.anonKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
        persistSession: true,
      },
    }),
  );

  return browserClientPromise;
}
