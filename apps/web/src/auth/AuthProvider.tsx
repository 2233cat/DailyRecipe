import type { Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AuthContext, type AuthContextValue } from "./auth-context";
import { completeWechatLogin, signInWithWechat as completeNativeWechatLogin } from "./wechat-login";
import { getSupabaseClient, isSupabaseConfigured } from "../lib/supabase";

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isSupabaseConfigured();
  const [loading, setLoading] = useState(configured);
  const [session, setSession] = useState<Session | null>(null);
  const [wechatLoginError, setWechatLoginError] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) return;

    let active = true;
    let unsubscribe: (() => void) | undefined;

    void getSupabaseClient()
      .then(async (client) => {
        if (!active) return;

        const wechatResult = await completeWechatLogin(client);
        if (!active) return;
        if (wechatResult.errorMessage) setWechatLoginError(wechatResult.errorMessage);

        const {
          data: { subscription },
        } = client.auth.onAuthStateChange((_event, nextSession) => {
          setSession(nextSession);
          setLoading(false);
        });
        unsubscribe = subscription.unsubscribe;

        return client.auth.getSession();
      })
      .then((result) => {
        if (!active || !result) return;
        setSession(result.data.session);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [configured]);

  const signOut = useCallback(async () => {
    if (!configured) return;
    const client = await getSupabaseClient();
    await client.auth.signOut();
  }, [configured]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!configured) throw new Error("Supabase is not configured.");
      const client = await getSupabaseClient();
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    [configured],
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      if (!configured) throw new Error("Supabase is not configured.");
      const client = await getSupabaseClient();
      const { data, error } = await client.auth.signUp({ email, password });
      if (error) throw error;
      return { needsEmailConfirmation: data.session === null };
    },
    [configured],
  );

  const signInWithWechat = useCallback(async () => {
    if (!configured) throw new Error("Supabase is not configured.");
    const client = await getSupabaseClient();
    await completeNativeWechatLogin(client);
  }, [configured]);

  const clearWechatLoginError = useCallback(() => setWechatLoginError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured,
      loading,
      session,
      user: session?.user ?? null,
      wechatLoginError,
      signIn,
      signUp,
      signInWithWechat,
      signOut,
      clearWechatLoginError,
    }),
    [
      clearWechatLoginError,
      configured,
      loading,
      session,
      signIn,
      signInWithWechat,
      signOut,
      signUp,
      wechatLoginError,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
