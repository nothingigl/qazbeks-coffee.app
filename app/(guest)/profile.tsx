import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  Globe,
  LogOut,
  Mail,
  Moon,
  Phone,
  ShieldCheck,
  Snowflake,
  User,
} from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useDevPreview } from "@/contexts/DevPreviewContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useResponsive } from "@/hooks/useResponsive";
import { PALETTE } from "@/constants/theme";
import { InstallAppBlock } from "@/components/InstallAppBlock";
import { SocialLinksBlock } from "@/components/SocialLinksBlock";
import { BrandLogo } from "@/components/BrandLogo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export default function GuestProfileScreen() {
  const { profile, signOut } = useAuth();
  const { previewRole, sandboxMode, impersonatedUser, sandboxGuest } =
    useDevPreview();
  const {
    colors,
    isDark,
    toggleDarkMode,
    newYearMode,
    isNewYearForced,
    toggleNewYearMode,
  } = useTheme();
  const { t } = useLanguage();
  const { isWide, paddingX } = useResponsive();
  const router = useRouter();

  const isSandboxGuest =
    profile?.role === "developer" && previewRole === "guest" && sandboxMode;
  const isImpersonatingGuest =
    profile?.role === "developer" &&
    previewRole === "guest" &&
    !sandboxMode &&
    Boolean(impersonatedUser);

  const displayName = isImpersonatingGuest
    ? impersonatedUser?.full_name
    : isSandboxGuest
    ? sandboxGuest.guestName
    : profile?.full_name;
  const displayPhone = isImpersonatingGuest
    ? impersonatedUser?.phone
    : isSandboxGuest
    ? "+7 701 000 84 92"
    : profile?.phone;
  const displayEmail = isImpersonatingGuest
    ? impersonatedUser?.email
    : isSandboxGuest
    ? "sandbox.guest@qazbeks.coffee"
    : profile?.email;

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingHorizontal: paddingX,
            maxWidth: isWide ? 960 : 480,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <BrandLogo size={38} rounded />
          <Text style={[styles.title, { color: colors.text }]}>
            {t("profile.title")}
          </Text>
        </View>

        <View style={[styles.columns, isWide && styles.columnsWide]}>
          <View style={[styles.col, isWide && { flex: 1 }]}>
            {/* Personal info card */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.infoRow}>
                <User size={18} color={colors.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: colors.textMuted }]}>
                    {t("profile.name")}
                  </Text>
                  <Text style={[styles.value, { color: colors.text }]}>
                    {displayName || t("common.notSpecified")}
                  </Text>
                </View>
              </View>

              <View
                style={[styles.divider, { backgroundColor: colors.border }]}
              />

              <View style={styles.infoRow}>
                <Phone size={18} color={colors.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: colors.textMuted }]}>
                    {t("profile.phone")}
                  </Text>
                  <Text style={[styles.value, { color: colors.text }]}>
                    {displayPhone || t("common.notSpecified")}
                  </Text>
                </View>
              </View>

              <View
                style={[styles.divider, { backgroundColor: colors.border }]}
              />

              <View style={styles.infoRow}>
                <Mail size={18} color={colors.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: colors.textMuted }]}>
                    {t("profile.google")}
                  </Text>
                  <Text style={[styles.value, { color: colors.text }]}>
                    {displayEmail || "—"}
                  </Text>
                </View>
              </View>

              <View style={styles.privacyBox}>
                <ShieldCheck size={16} color={PALETTE.evergreen} />
                <Text style={styles.privacyText}>{t("profile.privacy")}</Text>
              </View>
            </View>

            {isWide ? (
              <Pressable
                style={[
                  styles.logoutBtn,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
                onPress={handleSignOut}
              >
                <LogOut size={18} color={PALETTE.danger} />
                <Text style={styles.logoutText}>{t("common.signOutFull")}</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={[styles.col, isWide && { flex: 1 }]}>
            {/* Language & Appearance toggles */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.toggleRow}>
                <View style={[styles.toggleLeft, { flex: 1, paddingRight: 8 }]}>
                  <Globe size={18} color={colors.accent} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.toggleTitle, { color: colors.text }]}>
                      {t("common.language")}
                    </Text>
                    <Text
                      style={[styles.toggleSub, { color: colors.textMuted }]}
                    >
                      {t("common.languageSub")}
                    </Text>
                  </View>
                </View>
                <LanguageSwitcher compact />
              </View>

              <View
                style={[styles.divider, { backgroundColor: colors.border }]}
              />

              <View style={styles.toggleRow}>
                <View style={[styles.toggleLeft, { flex: 1, paddingRight: 8 }]}>
                  <Moon size={18} color={colors.accent} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.toggleTitle, { color: colors.text }]}>
                      {t("profile.darkTheme")}
                    </Text>
                    <Text
                      style={[styles.toggleSub, { color: colors.textMuted }]}
                    >
                      {t("profile.darkThemeSub")}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={isDark}
                  onValueChange={toggleDarkMode}
                  trackColor={{ false: "#D8CBC0", true: PALETTE.caramel }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View
                style={[styles.divider, { backgroundColor: colors.border }]}
              />

              <View style={styles.toggleRow}>
                <View style={[styles.toggleLeft, { flex: 1, paddingRight: 8 }]}>
                  <Snowflake size={18} color={colors.accent} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.toggleTitle, { color: colors.text }]}>
                      {t("profile.nyMode")}
                    </Text>
                    <Text
                      style={[styles.toggleSub, { color: colors.textMuted }]}
                    >
                      {t("profile.nyModeSub")}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={newYearMode}
                  disabled={isNewYearForced}
                  onValueChange={toggleNewYearMode}
                  trackColor={{ false: "#D8CBC0", true: PALETTE.caramel }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>

            {/* Browser-only PWA install block */}
            <InstallAppBlock />

            {/* Instagram, 2GIS, WhatsApp */}
            <SocialLinksBlock variant="card" />

            {!isWide ? (
              <Pressable
                style={[
                  styles.logoutBtn,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
                onPress={handleSignOut}
              >
                <LogOut size={18} color={PALETTE.danger} />
                <Text style={styles.logoutText}>{t("common.signOutFull")}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    paddingTop: 12,
    paddingBottom: 32,
    gap: 16,
    width: "100%",
    alignSelf: "center",
  },
  columns: {
    gap: 16,
  },
  columnsWide: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 20,
  },
  col: {
    gap: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 6,
  },
  label: {
    fontSize: 12,
  },
  value: {
    fontSize: 15,
    fontWeight: "600",
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  privacyBox: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "rgba(45, 106, 79, 0.12)",
    padding: 12,
    borderRadius: 14,
  },
  privacyText: {
    flex: 1,
    fontSize: 12,
    color: PALETTE.evergreen,
    lineHeight: 17,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  toggleLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  toggleTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  toggleSub: {
    fontSize: 12,
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 15,
  },
  logoutText: {
    color: PALETTE.danger,
    fontSize: 15,
    fontWeight: "700",
  },
});
