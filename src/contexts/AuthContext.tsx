import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { completeOnboarding, fetchMyProfile } from "@/lib/api";
import { clearOfflineGuestCard } from "@/lib/offlineQr";
import type { UserProfile } from "@/types/database";

WebBrowser.maybeCompleteAuthSession();

interface AuthContextValue {
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  authError: string | null;
  isConfigured: boolean;
  signInWithGoogle: () => Promise<void>;
  submitOnboarding: (fullName: string, phone: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      const p = await fetchMyProfile();
      setProfile(p);
    } catch (e: any) {
      setAuthError(e?.message ?? "Не удалось загрузить профиль");
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data: { session: initialSession } }) => {
        if (!mounted) return;
        setSession(initialSession);
        if (initialSession) {
          await loadProfile();
        }
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession) {
        await loadProfile();
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);

    if (!isSupabaseConfigured) {
      setAuthError(
        "Supabase не настроен. Укажите EXPO_PUBLIC_SUPABASE_URL и EXPO_PUBLIC_SUPABASE_ANON_KEY в .env"
      );
      return;
    }

    try {
      if (Platform.OS === "web") {
        const redirectTo =
          typeof window !== "undefined"
            ? window.location.origin
            : process.env.EXPO_PUBLIC_WEB_URL;

        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo,
            queryParams: {
              access_type: "offline",
              prompt: "select_account",
            },
          },
        });
        if (error) throw error;
        return;
      }

      const redirectUrl = AuthSession.makeRedirectUri({
        scheme: "qazbekscoffee",
        path: "auth/callback",
      });

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          skipBrowserRedirect: true,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) throw error;
      if (!data?.url) throw new Error("Не получена ссылка Google OAuth");

      const result = await WebBrowser.openAuthSessionAsync(
        data.url,
        redirectUrl
      );

      if (result.type === "success" && result.url) {
        const parsedUrl = new URL(result.url);
        const code = parsedUrl.searchParams.get("code");
        if (code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        } else {
          // Implicit flow fallback (access_token in hash)
          const hashParams = new URLSearchParams(parsedUrl.hash.replace(/^#/, ""));
          const access_token = hashParams.get("access_token");
          const refresh_token = hashParams.get("refresh_token");
          if (access_token && refresh_token) {
            const { error: sessionError } = await supabase.auth.setSession({
              access_token,
              refresh_token,
            });
            if (sessionError) throw sessionError;
          }
        }
      }
    } catch (e: any) {
      setAuthError(e?.message ?? "Ошибка входа через Google");
    }
  }, []);

  const submitOnboarding = useCallback(async (fullName: string, phone: string) => {
    const updated = await completeOnboarding(fullName, phone);
    setProfile(updated);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!session) return;
    await loadProfile();
  }, [session, loadProfile]);

  const signOut = useCallback(async () => {
    await clearOfflineGuestCard();
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        authError,
        isConfigured: isSupabaseConfigured,
        signInWithGoogle,
        submitOnboarding,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
