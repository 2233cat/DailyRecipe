import { Capacitor, registerPlugin } from "@capacitor/core";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "../lib/supabase";

export interface WechatLoginStartResult {
  configured: boolean;
  qrDataUrl?: string;
  expiresAt?: string;
  message?: string;
}

export interface WechatCallbackResult {
  handled: boolean;
  errorMessage: string | null;
}

interface NativeWechatAuthPlugin {
  login(options: { appId: string; state: string }): Promise<{
    code: string;
    state: string;
  }>;
}

const NativeWechatAuth = registerPlugin<NativeWechatAuthPlugin>("WechatAuth");

function clearWechatCallbackParams() {
  const url = new URL(window.location.href);
  url.searchParams.delete("wechat_token_hash");
  url.searchParams.delete("wechat_error");
  window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
}

export async function startWechatLogin(signal?: AbortSignal): Promise<WechatLoginStartResult> {
  const config = getSupabaseConfig();
  if (!config) {
    return { configured: false, message: "配置 Supabase 后可启用微信扫码登录。" };
  }

  const response = await fetch(`${config.url}/functions/v1/wechat-oauth`, {
    method: "POST",
    signal,
    headers: {
      apikey: config.anonKey,
      Authorization: `Bearer ${config.anonKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ action: "start" }),
  });
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;

  if (response.status === 503 && payload.configured === false) {
    return {
      configured: false,
      message:
        typeof payload.message === "string"
          ? payload.message
          : "微信开放平台尚未配置，暂时无法生成登录二维码。",
    };
  }

  if (!response.ok) {
    throw new Error(typeof payload.error === "string" ? payload.error : "微信登录启动失败。");
  }
  if (typeof payload.qrDataUrl !== "string") {
    throw new Error("微信登录服务未返回二维码。");
  }

  return {
    configured: true,
    qrDataUrl: payload.qrDataUrl,
    expiresAt: typeof payload.expiresAt === "string" ? payload.expiresAt : undefined,
  };
}

export async function signInWithWechat(client: SupabaseClient): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    throw new Error("微信登录需要在 CookCook 手机 App 中使用。");
  }

  const config = getSupabaseConfig();
  if (!config) throw new Error("配置 Supabase 后可启用微信登录。");

  const startResponse = await fetch(`${config.url}/functions/v1/wechat-oauth`, {
    method: "POST",
    headers: {
      apikey: config.anonKey,
      Authorization: `Bearer ${config.anonKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ action: "mobile_start" }),
  });
  const startPayload = (await startResponse.json().catch(() => ({}))) as Record<string, unknown>;
  if (startResponse.status === 503 && startPayload.configured === false) {
    throw new Error(
      typeof startPayload.message === "string" ? startPayload.message : "微信开放平台尚未配置。",
    );
  }
  if (!startResponse.ok) {
    throw new Error(
      typeof startPayload.error === "string" ? startPayload.error : "微信登录启动失败。",
    );
  }
  if (typeof startPayload.appId !== "string" || typeof startPayload.state !== "string") {
    throw new Error("微信登录服务返回的数据不完整。");
  }

  const nativeResult = await NativeWechatAuth.login({
    appId: startPayload.appId,
    state: startPayload.state,
  });
  if (!nativeResult.code || nativeResult.state !== startPayload.state) {
    throw new Error("微信授权信息无效，请重新登录。");
  }

  const completeResponse = await fetch(`${config.url}/functions/v1/wechat-oauth`, {
    method: "POST",
    headers: {
      apikey: config.anonKey,
      Authorization: `Bearer ${config.anonKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "mobile_complete",
      code: nativeResult.code,
      state: nativeResult.state,
    }),
  });
  const completePayload = (await completeResponse.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;
  if (!completeResponse.ok || typeof completePayload.tokenHash !== "string") {
    throw new Error(
      typeof completePayload.error === "string" ? completePayload.error : "微信登录失败。",
    );
  }

  const { error } = await client.auth.verifyOtp({
    token_hash: completePayload.tokenHash,
    type: "magiclink",
  });
  if (error) throw new Error("微信登录凭据已失效，请重新登录。");
}

export async function completeWechatLogin(client: SupabaseClient): Promise<WechatCallbackResult> {
  const params = new URLSearchParams(window.location.search);
  const tokenHash = params.get("wechat_token_hash");
  const errorCode = params.get("wechat_error");
  if (!tokenHash && !errorCode) return { handled: false, errorMessage: null };

  try {
    if (errorCode) {
      const errorMessages: Record<string, string> = {
        access_denied: "已取消微信登录。",
        invalid_state: "微信登录状态已失效，请重新扫码。",
        wechat_exchange_failed: "微信授权失败，请稍后重试。",
      };
      return {
        handled: true,
        errorMessage: errorMessages[errorCode] ?? "微信登录失败，请重新扫码。",
      };
    }

    const { error } = await client.auth.verifyOtp({
      token_hash: tokenHash!,
      type: "magiclink",
    });
    if (error) return { handled: true, errorMessage: "微信登录凭据已失效，请重新扫码。" };
    return { handled: true, errorMessage: null };
  } finally {
    clearWechatCallbackParams();
  }
}
