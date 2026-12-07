import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Redirect, useRouter } from "expo-router";
import Svg, { Path } from "react-native-svg";
import { AlertCircle, ShieldCheck } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { PALETTE } from "@/constants/theme";
import { QLogo } from "@/components/QLogo";
import type { UserRole } from "@/types/database";

function GoogleIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45c-.28 1.48-1.12 2.74-2.38 3.58v2.97h3.85c2.25-2.07 3.57-5.12 3.57-8.58z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.85-2.97c-1.07.72-2.44 1.15-4.1 1.15-3.15 0-5.82-2.13-6.77-4.99H1.25v3.06C3.23 21.29 7.3 24 12 24z"
      />
      <Path
        fill="#FBBC05"
        d="M5.23 14.28A7.2 7.2 0 0 1 4.85 12c0-.79.14-1.56.38-2.28V6.66H1.25A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.25 5.34l3.98-3.06z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.3 0 3.23 2.71 1.25 6.66l3.98 3.06C6.18 6.88 8.85 4.75 12 4.75z"
      />
    </Svg>
  );
}

/**
 * Unified login screen for all roles (guest, barista, owner):
 * Google OAuth only (no SMS, no password forms).
 * When Supabase env vars are not set yet, shows a friendly setup notice + Demo Mode switcher.
 */
export default function LoginScreen() {
  const { session, profile, signInWithGoogle, enterDemoRole, authError, isConfigured } =
    useAuth();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  if (session && profile) {
    return <Redirect href="/" />;
  }

  const handleGoogleSignIn = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = (role: UserRole) => {
    enterDemoRole(role);
    if (role === "owner") router.replace("/(owner)");
    else if (role === "barista") router.replace("/(barista)");
    else router.replace("/(guest)");
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandBlock}>
          <View style={styles.logoWrap}>
            <QLogo
              size={74}
              color={PALETTE.espresso}
              accentColor={PALETTE.oatCream}
            />
          </View>
          <Text style={styles.brandName}>QAZBEK&apos;S COFFEE</Text>
          <Text style={styles.tagline}>Искусство в каждой чашке</Text>

          <View style={styles.promoPill}>
            <Text style={styles.promoText}>Программа лояльности 5+1</Text>
          </View>
        </View>

        <View style={styles.actionBlock}>
          {!isConfigured ? (
            <View style={styles.demoCard}>
              <View style={styles.demoHeader}>
                <AlertCircle size={16} color={PALETTE.caramel} />
                <Text style={styles.demoTitle}>
                  Демо-режим (Supabase не подключён)
                </Text>
              </View>
              <Text style={styles.demoDesc}>
                Добавьте EXPO_PUBLIC_SUPABASE_URL и EXPO_PUBLIC_SUPABASE_ANON_KEY
                в Vercel для входа через Google, либо протестируйте интерфейсы
                прямо сейчас:
              </Text>
              <View style={styles.demoBtnRow}>
                <Pressable
                  style={styles.demoRoleBtn}
                  onPress={() => handleDemo("guest")}
                >
                  <Text style={styles.demoRoleText}>Гость</Text>
                </Pressable>
                <Pressable
                  style={styles.demoRoleBtn}
                  onPress={() => handleDemo("barista")}
                >
                  <Text style={styles.demoRoleText}>Бариста</Text>
                </Pressable>
                <Pressable
                  style={styles.demoRoleBtn}
                  onPress={() => handleDemo("owner")}
                >
                  <Text style={styles.demoRoleText}>Владелец</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {authError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{authError}</Text>
            </View>
          ) : null}

          <Pressable
            style={({ pressed }) => [
              styles.googleBtn,
              pressed && styles.googleBtnPressed,
            ]}
            onPress={handleGoogleSignIn}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color={PALETTE.espresso} />
            ) : (
              <>
                <GoogleIcon />
                <Text style={styles.googleBtnText}>Войти через Google</Text>
              </>
            )}
          </Pressable>

          <View style={styles.privacyRow}>
            <ShieldCheck size={15} color={PALETTE.evergreen} />
            <Text style={styles.privacyText}>
              Без SMS-кодов. Ваши контакты защищены и не видны на кассе.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PALETTE.oatCream,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingVertical: 32,
    justifyContent: "space-between",
    maxWidth: 460,
    width: "100%",
    alignSelf: "center",
  },
  brandBlock: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
  },
  logoWrap: {
    width: 108,
    height: 108,
    borderRadius: 32,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: PALETTE.divider,
    marginBottom: 22,
    shadowColor: PALETTE.espresso,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  brandName: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 2.2,
    color: PALETTE.espresso,
    textAlign: "center",
  },
  tagline: {
    marginTop: 8,
    fontSize: 15,
    fontStyle: "italic",
    color: PALETTE.espressoMuted,
    textAlign: "center",
  },
  promoPill: {
    marginTop: 20,
    backgroundColor: PALETTE.espresso,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  promoText: {
    color: PALETTE.caramelLight,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  actionBlock: {
    gap: 14,
  },
  demoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: PALETTE.divider,
    gap: 10,
  },
  demoHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  demoTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: PALETTE.espresso,
  },
  demoDesc: {
    fontSize: 12,
    color: PALETTE.espressoMuted,
    lineHeight: 17,
  },
  demoBtnRow: {
    flexDirection: "row",
    gap: 8,
  },
  demoRoleBtn: {
    flex: 1,
    backgroundColor: PALETTE.espresso,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
  },
  demoRoleText: {
    color: "#FAF6F0",
    fontSize: 13,
    fontWeight: "700",
  },
  errorBox: {
    backgroundColor: PALETTE.dangerSoft,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#EBC3C3",
  },
  errorText: {
    color: PALETTE.danger,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: PALETTE.divider,
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 20,
    shadowColor: PALETTE.espresso,
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  googleBtnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  googleBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: PALETTE.espresso,
  },
  privacyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 10,
  },
  privacyText: {
    fontSize: 12,
    color: PALETTE.espressoMuted,
    textAlign: "center",
    flexShrink: 1,
  },
});
