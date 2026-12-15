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
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useResponsive } from "@/hooks/useResponsive";
import { PALETTE } from "@/constants/theme";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggleButton } from "@/components/ThemeToggleButton";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { InstallAppBlock } from "@/components/InstallAppBlock";
import { SocialLinksBlock } from "@/components/SocialLinksBlock";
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
 * Responsive across phone (single column) and tablet/laptop/desktop (2-column split).
 */
export default function LoginScreen() {
  const {
    session,
    profile,
    signInWithGoogle,
    enterDemoRole,
    authError,
    isConfigured,
  } = useAuth();
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const { isWide, paddingX } = useResponsive();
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
    if (role === "developer") router.replace("/(developer)");
    else if (role === "owner") router.replace("/(owner)");
    else if (role === "barista") router.replace("/(barista)");
    else router.replace("/(guest)");
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          {
            paddingHorizontal: paddingX,
            maxWidth: isWide ? 940 : 480,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top bar with KZ·RU·EN language switcher & theme toggle */}
        <View style={styles.topBar}>
          <LanguageSwitcher compact />
          <ThemeToggleButton />
        </View>

        <View style={[styles.mainWrap, isWide && styles.mainWrapWide]}>
          {/* Brand block */}
          <View style={[styles.brandBlock, isWide && styles.brandBlockWide]}>
            <BrandLogo
              size={isWide ? 140 : 112}
              rounded
              style={styles.logoShadow}
            />
            <Text
              style={[
                styles.brandName,
                isWide && { fontSize: 28 },
                { color: colors.text },
              ]}
            >
              QAZBEK&apos;S COFFEE
            </Text>
            <Text style={[styles.tagline, { color: colors.textMuted }]}>
              {t("brand.tagline")}
            </Text>

            <View
              style={[
                styles.promoPill,
                {
                  backgroundColor: isDark
                    ? colors.cardElevated
                    : PALETTE.espresso,
                  borderColor: colors.border,
                  borderWidth: isDark ? 1 : 0,
                },
              ]}
            >
              <Text style={[styles.promoText, { color: colors.accentLight }]}>
                {t("brand.programPill")}
              </Text>
            </View>
          </View>

          {/* Auth & install actions */}
          <View
            style={[
              styles.actionBlock,
              isWide && [
                styles.actionBlockWide,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ],
            ]}
          >
            {!isConfigured ? (
              <View
                style={[
                  styles.demoCard,
                  {
                    backgroundColor: isWide ? colors.cardElevated : colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.demoHeader}>
                  <AlertCircle size={16} color={colors.accent} />
                  <Text style={[styles.demoTitle, { color: colors.text }]}>
                    {t("login.demoTitle")}
                  </Text>
                </View>
                <Text style={[styles.demoDesc, { color: colors.textMuted }]}>
                  {t("login.demoDesc")}
                </Text>
                <View style={styles.demoBtnRow}>
                  <Pressable
                    style={[
                      styles.demoRoleBtn,
                      {
                        backgroundColor: isDark
                          ? colors.accent
                          : PALETTE.espresso,
                      },
                    ]}
                    onPress={() => handleDemo("guest")}
                  >
                    <Text style={styles.demoRoleText}>{t("common.guest")}</Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.demoRoleBtn,
                      {
                        backgroundColor: isDark
                          ? colors.accent
                          : PALETTE.espresso,
                      },
                    ]}
                    onPress={() => handleDemo("barista")}
                  >
                    <Text style={styles.demoRoleText}>
                      {t("common.barista")}
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.demoRoleBtn,
                      {
                        backgroundColor: isDark
                          ? colors.accent
                          : PALETTE.espresso,
                      },
                    ]}
                    onPress={() => handleDemo("owner")}
                  >
                    <Text style={styles.demoRoleText}>{t("common.owner")}</Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.demoRoleBtn,
                      {
                        backgroundColor: PALETTE.evergreen,
                      },
                    ]}
                    onPress={() => handleDemo("developer")}
                  >
                    <Text style={styles.demoRoleText}>
                      {t("common.developer")}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {authError ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: colors.dangerSoft,
                    borderColor: colors.danger,
                  },
                ]}
              >
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {authError}
                </Text>
              </View>
            ) : null}

            <Pressable
              style={({ pressed }) => [
                styles.googleBtn,
                {
                  backgroundColor: isWide ? colors.bg : colors.card,
                  borderColor: colors.border,
                },
                pressed && styles.googleBtnPressed,
              ]}
              onPress={handleGoogleSignIn}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color={colors.accent} />
              ) : (
                <>
                  <GoogleIcon />
                  <Text style={[styles.googleBtnText, { color: colors.text }]}>
                    {t("login.googleBtn")}
                  </Text>
                </>
              )}
            </Pressable>

            {/* Privacy caption */}
            <View style={styles.privacyRow}>
              <ShieldCheck size={15} color={colors.evergreen} />
              <Text style={[styles.privacyText, { color: colors.textMuted }]}>
                {t("login.privacy")}
              </Text>
            </View>

            {/* Browser-only PWA install block */}
            <InstallAppBlock compact />

            {/* Compact Instagram, 2GIS, WhatsApp row */}
            <View style={styles.socialWrap}>
              <SocialLinksBlock variant="compact" />
            </View>
          </View>
        </View>

        <View style={{ height: isWide ? 24 : 0 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    width: "100%",
    alignSelf: "center",
    paddingTop: 12,
    paddingBottom: 24,
    justifyContent: "space-between",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  mainWrap: {
    flex: 1,
    justifyContent: "space-between",
  },
  mainWrapWide: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 48,
    paddingVertical: 24,
  },
  brandBlock: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
  },
  brandBlockWide: {
    flex: 1,
    paddingVertical: 0,
  },
  actionBlockWide: {
    flex: 1,
    maxWidth: 440,
    borderRadius: 28,
    borderWidth: 1,
    padding: 28,
  },
  logoShadow: {
    marginBottom: 18,
    shadowColor: PALETTE.espresso,
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  brandName: {
    fontSize: 23,
    fontWeight: "800",
    letterSpacing: 2,
    textAlign: "center",
  },
  tagline: {
    marginTop: 6,
    fontSize: 14,
    fontStyle: "italic",
    textAlign: "center",
  },
  promoPill: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  promoText: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  actionBlock: {
    gap: 12,
  },
  demoCard: {
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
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
  },
  demoDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  demoBtnRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  demoRoleBtn: {
    flexGrow: 1,
    flexBasis: "47%",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  demoRoleText: {
    color: "#FAF6F0",
    fontSize: 13,
    fontWeight: "700",
  },
  errorBox: {
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    borderWidth: 1.5,
    borderRadius: 18,
    paddingVertical: 15,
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
  },
  privacyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
  },
  privacyText: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 17,
    maxWidth: 280,
  },
  socialWrap: {
    marginTop: 4,
  },
});
