import { createClient } from "npm:@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const STATE_TTL_MS = 5 * 60 * 1000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

interface WechatConfig {
  appId: string;
  appSecret: string;
  redirectUri: string;
  stateSecret: string;
  appUrl: string;
  supabaseUrl: string;
  serviceRoleKey: string;
}

interface WechatTokenResponse {
  access_token?: string;
  openid?: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

interface WechatProfile {
  nickname?: string;
  headimgurl?: string;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Cache-Control": "no-store",
      "Content-Type": "application/json",
    },
  });
}

function readConfig(): WechatConfig | null {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const appId = Deno.env.get("WECHAT_APP_ID");
  const appSecret = Deno.env.get("WECHAT_APP_SECRET");
  const stateSecret = Deno.env.get("WECHAT_STATE_SECRET") ?? appSecret;
  const appUrl = (Deno.env.get("APP_URL") ?? "http://127.0.0.1:5173").replace(/\/$/, "");
  const redirectUri =
    Deno.env.get("WECHAT_REDIRECT_URI") ??
    (supabaseUrl ? `${supabaseUrl}/functions/v1/wechat-oauth` : undefined);

  if (!supabaseUrl || !serviceRoleKey || !appId || !appSecret || !stateSecret || !redirectUri) {
    return null;
  }
  return {
    appId,
    appSecret,
    redirectUri,
    stateSecret,
    appUrl,
    supabaseUrl,
    serviceRoleKey,
  };
}

function base64UrlEncode(value: string | Uint8Array) {
  const bytes = typeof value === "string" ? encoder.encode(value) : value;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlDecode(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);
  return decoder.decode(Uint8Array.from(binary, (character) => character.charCodeAt(0)));
}

async function hmacKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function createState(secret: string) {
  const payload = base64UrlEncode(
    JSON.stringify({
      exp: Date.now() + STATE_TTL_MS,
      nonce: crypto.randomUUID(),
    }),
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    await hmacKey(secret),
    encoder.encode(payload),
  );
  return `${payload}.${base64UrlEncode(new Uint8Array(signature))}`;
}

async function verifyState(secret: string, state: string) {
  const [payload, signature] = state.split(".");
  if (!payload || !signature) return false;

  const signatureBytes = Uint8Array.from(
    atob(
      signature
        .replace(/-/g, "+")
        .replace(/_/g, "/")
        .padEnd(Math.ceil(signature.length / 4) * 4, "="),
    ),
    (character) => character.charCodeAt(0),
  );
  const valid = await crypto.subtle.verify(
    "HMAC",
    await hmacKey(secret),
    signatureBytes,
    encoder.encode(payload),
  );
  if (!valid) return false;

  try {
    const parsed = JSON.parse(base64UrlDecode(payload)) as { exp?: number };
    return typeof parsed.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

async function hashIdentity(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function exchangeWechatCode(config: WechatConfig, code: string) {
  const tokenUrl = new URL("https://api.weixin.qq.com/sns/oauth2/access_token");
  tokenUrl.searchParams.set("appid", config.appId);
  tokenUrl.searchParams.set("secret", config.appSecret);
  tokenUrl.searchParams.set("code", code);
  tokenUrl.searchParams.set("grant_type", "authorization_code");

  const response = await fetch(tokenUrl);
  const payload = (await response.json()) as WechatTokenResponse;
  if (!response.ok || payload.errcode || !payload.access_token || !payload.openid) {
    throw new Error(`WeChat token exchange failed: ${payload.errmsg ?? response.status}`);
  }
  return payload as WechatTokenResponse & { access_token: string; openid: string };
}

async function fetchWechatProfile(config: WechatConfig, token: WechatTokenResponse) {
  if (!token.access_token || !token.openid) return {};
  const profileUrl = new URL("https://api.weixin.qq.com/sns/userinfo");
  profileUrl.searchParams.set("access_token", token.access_token);
  profileUrl.searchParams.set("openid", token.openid);
  profileUrl.searchParams.set("lang", "zh_CN");

  try {
    const response = await fetch(profileUrl);
    if (!response.ok) return {};
    return (await response.json()) as WechatProfile;
  } catch {
    return {};
  }
}

function appRedirect(config: WechatConfig, params: Record<string, string>) {
  const url = new URL(config.appUrl);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return Response.redirect(url.toString(), 302);
}

async function createWechatSession(config: WechatConfig, code: string) {
  const token = await exchangeWechatCode(config, code);
  const profile = await fetchWechatProfile(config, token);
  const identity = token.unionid ?? token.openid;
  const accountHash = await hashIdentity(identity);
  const admin = createClient(config.supabaseUrl, config.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: `wechat-${accountHash}@login.cookcook.app`,
    options: {
      redirectTo: config.appUrl,
      data: {
        display_name: profile.nickname ?? "微信用户",
        avatar_url: profile.headimgurl ?? null,
        auth_provider: "wechat",
        wechat_account_hash: accountHash,
      },
    },
  });

  if (error || !data.properties?.hashed_token) {
    throw error ?? new Error("Supabase login token was not generated");
  }
  return {
    tokenHash: data.properties.hashed_token,
    verificationType: data.properties.verification_type,
  };
}

async function handleCallback(config: WechatConfig, requestUrl: URL) {
  const wechatError = requestUrl.searchParams.get("error");
  if (wechatError) return appRedirect(config, { wechat_error: "access_denied" });

  const code = requestUrl.searchParams.get("code");
  const state = requestUrl.searchParams.get("state");
  if (!code || !state || !(await verifyState(config.stateSecret, state))) {
    return appRedirect(config, { wechat_error: "invalid_state" });
  }

  try {
    const session = await createWechatSession(config, code);
    return appRedirect(config, {
      wechat_token_hash: session.tokenHash,
      wechat_type: session.verificationType,
    });
  } catch (error) {
    console.error("WeChat login callback failed", error);
    return appRedirect(config, { wechat_error: "wechat_exchange_failed" });
  }
}

async function startMobileLogin(config: WechatConfig) {
  return jsonResponse({
    configured: true,
    appId: config.appId,
    state: await createState(config.stateSecret),
    expiresAt: new Date(Date.now() + STATE_TTL_MS).toISOString(),
  });
}

async function completeMobileLogin(config: WechatConfig, payload: Record<string, unknown>) {
  const code = typeof payload.code === "string" ? payload.code : "";
  const state = typeof payload.state === "string" ? payload.state : "";
  if (!code || !state || !(await verifyState(config.stateSecret, state))) {
    return jsonResponse({ error: "微信登录状态已失效，请重新登录。" }, 400);
  }

  try {
    const session = await createWechatSession(config, code);
    return jsonResponse({
      configured: true,
      tokenHash: session.tokenHash,
      verificationType: session.verificationType,
    });
  } catch (error) {
    console.error("Mobile WeChat login failed", error);
    return jsonResponse({ error: "微信授权失败，请稍后重试。" }, 502);
  }
}

serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const config = readConfig();
  const requestUrl = new URL(request.url);
  if (
    request.method === "GET" &&
    (requestUrl.searchParams.has("code") || requestUrl.searchParams.has("error"))
  ) {
    if (!config) return jsonResponse({ error: "WeChat OAuth is not configured" }, 503);
    return handleCallback(config, requestUrl);
  }

  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  if (!config) {
    return jsonResponse(
      {
        configured: false,
        message: "配置 WECHAT_APP_ID、WECHAT_APP_SECRET 和回调地址后可启用微信登录。",
      },
      503,
    );
  }

  try {
    const payload = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    if (payload.action === "mobile_start") return await startMobileLogin(config);
    if (payload.action === "mobile_complete") return await completeMobileLogin(config, payload);
    return jsonResponse({ error: "Unsupported WeChat login action." }, 400);
  } catch (error) {
    console.error("WeChat login start failed", error);
    return jsonResponse({ error: "微信登录服务启动失败。" }, 502);
  }
});
