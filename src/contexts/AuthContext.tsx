import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { completeOnboarding, fetchMyProfile } from "@/lib/api";
import { clearOfflineGuestCard } from "@/lib/offlineQr";
import { createDemoProfile } from "@/lib/demoData";
import type { UserProfile, UserRole } from "@/types/database";

if (Platform.OS !== "web") {
  try {
    const WebBrowser = require("expo-web-browser");
    WebBrowser.maybeCompleteAuthSession();
  } catch {
    // Ignore on unsupported platforms
  }
}

interface AuthContextValue {
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  authError: string | null;
  isConfigured: boolean;
  isDemoMode: boolean;
  signInWithGoogle: () => Promise<void>;
  enterDemoRole: (role: UserRole) => void;
  submitOnboarding: (fullName: string, phone: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      const p = await fetchMyProfile();
      setProfile(p);
    } catch {
      // Retry once in case auth.users -> public.users trigger is still committing
      await new Promise((r) => setTimeout(r, 600));
      try {
        const p = await fetchMyProfile();
        setProfile(p);
      } catch (e: any) {
        setAuthError(e?.message ?? "Не удалось загрузить профиль");
      }
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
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
        setIsDemoMode(false);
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

    if (!isSupabaseConfigured || !supabase) {
      setAuthError(
        "Supabase не подключён. Добавьте EXPO_PUBLIC_SUPABASE_URL и EXPO_PUBLIC_SUPABASE_ANON_KEY в настройки окружения, либо откройте Демо-режим ниже."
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

      const AuthSession = require("expo-auth-session");
      const WebBrowser = require("expo-web-browser");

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
          const hashParams = new URLSearchParams(
            parsedUrl.hash.replace(/^#/, "")
          );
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

  const enterDemoRole = useCallback((role: UserRole) => {
    setAuthError(null);
    setIsDemoMode(true);
    setProfile(createDemoProfile(role));
    setSession({ access_token: "demo" } as unknown as Session);
  }, []);

  const submitOnboarding = useCallback(async (fullName: string, phone: string) => {
    const updated = await completeOnboarding(fullName, phone);
    setProfile(updated);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!session || isDemoMode) return;
    await loadProfile();
  }, [session, isDemoMode, loadProfile]);

  const signOut = useCallback(async () => {
    await clearOfflineGuestCard();
    if (supabase && !isDemoMode) {
      await supabase.auth.signOut().catch(() => {});
    }
    setIsDemoMode(false);
    setSession(null);
    setProfile(null);
  }, [isDemoMode]);

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        authError,
        isConfigured: isSupabaseConfigured,
        isDemoMode,
        signInWithGoogle,
        enterDemoRole,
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
