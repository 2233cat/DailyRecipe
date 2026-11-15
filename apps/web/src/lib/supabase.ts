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

type BrowserLocation = Pick<Location, "protocol" | "hostname">;

interface RecipeImageUrlOptions {
  location?: BrowserLocation;
  development?: boolean;
  supabaseUrl?: string;
}

function isLocalHttpDevelopment(location: BrowserLocation | undefined) {
  if (!location || location.protocol !== "http:") return false;
  return (
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1" ||
    location.hostname === "[::1]"
  );
}

export function resolveRecipeImageUrl(sourceUrl?: string, options: RecipeImageUrlOptions = {}) {
  if (!sourceUrl) return undefined;

  try {
    const target = new URL(sourceUrl);
    if (!target.hostname.endsWith(".douguo.net")) return sourceUrl;

    // The source CDN has an invalid HTTPS certificate. An HTTP page can load the
    // original CDN over HTTP directly, which keeps local development usable
    // without the optional Edge Function image proxy.
    const location =
      options.location ?? (typeof window === "undefined" ? undefined : window.location);
    const development = options.development ?? import.meta.env.DEV;
    if (development && isLocalHttpDevelopment(location)) {
      target.protocol = "http:";
      return target.toString();
    }
  } catch {
    return sourceUrl;
  }

  const supabaseUrl = options.supabaseUrl ?? getSupabaseConfig()?.url;
  return supabaseUrl ? buildRecipeImageProxyUrl(sourceUrl, supabaseUrl) : sourceUrl;
}

export function getRecipeImageUrl(sourceUrl?: string) {
  return resolveRecipeImageUrl(sourceUrl);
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
