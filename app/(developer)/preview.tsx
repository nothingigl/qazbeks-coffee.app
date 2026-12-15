import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  Eye,
  LogOut,
  Minus,
  Monitor,
  Plus,
  Smartphone,
  Sparkles,
} from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useDevPreview, type PreviewRole } from "@/contexts/DevPreviewContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useResponsive } from "@/hooks/useResponsive";
import { PALETTE } from "@/constants/theme";
import { BrandLogo } from "@/components/BrandLogo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { FestiveConfetti } from "@/components/NewYearDecor";

export default function DeveloperPreviewScreen() {
  const { profile, isConfigured, signOut } = useAuth();
  const {
    sandboxMode,
    sandboxGuest,
    enterPreview,
    setSandboxMode,
    updateSandboxGuest,
    triggerSandboxConfetti,
  } = useDevPreview();
  const {
    colors,
    isDark,
    toggleDarkMode,
    newYearMode,
    isNewYearForced,
    setNewYearModeLocal,
  } = useTheme();
  const { t } = useLanguage();
  const { width, height, isDesktop, isTablet, isWide, contentMaxWidth, paddingX } =
    useResponsive();
  const router = useRouter();

  const [localConfetti, setLocalConfetti] = useState(false);

  const handleTestConfetti = () => {
    setLocalConfetti(true);
    triggerSandboxConfetti();
    setTimeout(() => setLocalConfetti(false), 2600);
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
  };

  const roleCards: { key: PreviewRole; label: string; desc: string }[] = [
    {
      key: "guest",
      label: t("common.guest"),
      desc: t("devPreview.roleGuestDesc"),
    },
    {
      key: "barista",
      label: t("common.barista"),
      desc: t("devPreview.roleBaristaDesc"),
    },
    {
      key: "owner",
      label: t("common.owner"),
      desc: t("devPreview.roleOwnerDesc"),
    },
  ];

  const breakpointLabel = isDesktop
    ? "Desktop"
    : isTablet
    ? "Tablet"
    : "Phone";

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <FestiveConfetti visible={localConfetti} />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { maxWidth: contentMaxWidth, paddingHorizontal: paddingX },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <BrandLogo size={36} rounded />
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("devPreview.title")}
            </Text>
            <Text style={[styles.sub, { color: colors.textMuted }]}>
              {t("devPreview.sub")}
            </Text>
          </View>
        </View>

        <View style={[isWide ? styles.wideRow : styles.stackCol]}>
          {/* Left column: Role Switcher + Diagnostics */}
          <View style={[isWide ? { flex: 0.95 } : undefined, { gap: 14 }]}>
            <View
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.sectionHeader}>
                <Eye size={17} color={colors.accent} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {t("devPreview.roleSwitcherTitle")}
                </Text>
              </View>

              {/* Sandbox vs Live mode switch */}
              <View
                style={[
                  styles.segment,
                  {
                    backgroundColor: colors.cardElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Pressable
                  onPress={() => setSandboxMode(true)}
                  style={[
                    styles.segmentBtn,
                    sandboxMode && { backgroundColor: PALETTE.evergreen },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: sandboxMode ? "#FAF6F0" : colors.textSecondary,
                      },
                    ]}
                  >
                    {t("devPreview.modeSandbox")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setSandboxMode(false)}
                  style={[
                    styles.segmentBtn,
                    !sandboxMode && { backgroundColor: PALETTE.danger },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: !sandboxMode ? "#FAF6F0" : colors.textSecondary,
                      },
                    ]}
                  >
                    {t("devPreview.modeLive")}
                  </Text>
                </Pressable>
              </View>

              <Text style={[styles.modeHint, { color: colors.textMuted }]}>
                {sandboxMode
                  ? t("devPreview.sandboxHint")
                  : t("devPreview.liveHint")}
              </Text>

              <View style={{ gap: 8, marginTop: 4 }}>
                {roleCards.map((rc) => (
                  <Pressable
                    key={rc.key}
                    onPress={() =>
                      enterPreview(rc.key, { sandbox: sandboxMode })
                    }
                    style={[
                      styles.roleLaunchCard,
                      {
                        backgroundColor: colors.cardElevated,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[styles.roleLaunchTitle, { color: colors.text }]}
                      >
                        {rc.label}
                      </Text>
                      <Text
                        style={[
                          styles.roleLaunchDesc,
                          { color: colors.textMuted },
                        ]}
                      >
                        {rc.desc}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.launchPill,
                        {
                          backgroundColor: isDark
                            ? colors.accent
                            : PALETTE.espresso,
                        },
                      ]}
                    >
                      <Text style={styles.launchPillText}>
                        {t("devPreview.openBtn")}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Dev Diagnostics & Sign out */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.sectionHeader}>
                {isDesktop ? (
                  <Monitor size={17} color={colors.accent} />
                ) : (
                  <Smartphone size={17} color={colors.accent} />
                )}
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {t("devPreview.diagTitle")}
                </Text>
              </View>

              <View style={styles.diagRow}>
                <Text style={[styles.diagLbl, { color: colors.textMuted }]}>
                  Developer
                </Text>
                <Text style={[styles.diagVal, { color: colors.text }]}>
                  {profile?.email ?? "—"}
                </Text>
              </View>
              <View style={styles.diagRow}>
                <Text style={[styles.diagLbl, { color: colors.textMuted }]}>
                  Backend
                </Text>
                <Text
                  style={[
                    styles.diagVal,
                    {
                      color: isConfigured ? PALETTE.evergreen : PALETTE.caramel,
                    },
                  ]}
                >
                  {isConfigured ? "Supabase Live" : "Demo Mode"}
                </Text>
              </View>
              <View style={styles.diagRow}>
                <Text style={[styles.diagLbl, { color: colors.textMuted }]}>
                  Platform
                </Text>
                <Text style={[styles.diagVal, { color: colors.text }]}>
                  {Platform.OS} · {breakpointLabel} ({Math.round(width)}×
                  {Math.round(height)})
                </Text>
              </View>

              <Pressable
                style={[
                  styles.logoutBtn,
                  {
                    backgroundColor: colors.cardElevated,
                    borderColor: colors.border,
                  },
                ]}
                onPress={handleSignOut}
              >
                <LogOut size={16} color={PALETTE.danger} />
                <Text style={styles.logoutText}>{t("common.signOutFull")}</Text>
              </Pressable>
            </View>
          </View>

          {/* Right column: Interactive Guest UI Sandbox */}
          <View style={[isWide ? { flex: 1.05 } : undefined, { gap: 14 }]}>
            <View
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.sectionHeader}>
                <Sparkles size={17} color={colors.accent} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {t("devPreview.sandboxTitle")}
                </Text>
              </View>
              <Text style={[styles.modeHint, { color: colors.textMuted }]}>
                {t("devPreview.sandboxSub")}
              </Text>

              <LoyaltyCard
                stamps={sandboxGuest.stamps}
                freeCups={sandboxGuest.freeCups}
                newYearMode={newYearMode}
              />

              <View style={styles.twoInputsRow}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.fieldLabel, { color: colors.textSecondary }]}
                  >
                    {t("devPreview.guestNameLabel")}
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.bg,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                    value={sandboxGuest.guestName}
                    onChangeText={(txt) =>
                      updateSandboxGuest({ guestName: txt })
                    }
                  />
                </View>
                <View style={{ width: 118 }}>
                  <Text
                    style={[styles.fieldLabel, { color: colors.textSecondary }]}
                  >
                    {t("devPreview.cardCodeLabel")}
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.bg,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                    value={sandboxGuest.cardCode}
                    onChangeText={(txt) =>
                      updateSandboxGuest({ cardCode: txt.toUpperCase() })
                    }
                    autoCapitalize="characters"
                  />
                </View>
              </View>

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                {t("devUsers.stampsLabel", { stamps: sandboxGuest.stamps })}
              </Text>
              <View style={styles.stampsBtnRow}>
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => updateSandboxGuest({ stamps: n })}
                    style={[
                      styles.stampBtn,
                      {
                        backgroundColor:
                          sandboxGuest.stamps === n
                            ? PALETTE.caramel
                            : colors.cardElevated,
                        borderColor:
                          sandboxGuest.stamps === n
                            ? PALETTE.caramel
                            : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color:
                          sandboxGuest.stamps === n ? "#FAF6F0" : colors.text,
                        fontWeight: "800",
                        fontSize: 13,
                      }}
                    >
                      {n}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  {t("devUsers.freeLabel")}
                </Text>
                <View style={styles.stepperRow}>
                  <Pressable
                    style={[
                      styles.stepBtn,
                      {
                        backgroundColor: colors.cardElevated,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() =>
                      updateSandboxGuest({
                        freeCups: Math.max(0, sandboxGuest.freeCups - 1),
                      })
                    }
                  >
                    <Minus size={14} color={colors.text} />
                  </Pressable>
                  <Text style={[styles.stepperVal, { color: colors.text }]}>
                    🎁 {sandboxGuest.freeCups}
                  </Text>
                  <Pressable
                    style={[
                      styles.stepBtn,
                      {
                        backgroundColor: colors.cardElevated,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() =>
                      updateSandboxGuest({
                        freeCups: sandboxGuest.freeCups + 1,
                      })
                    }
                  >
                    <Plus size={14} color={colors.text} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  {t("devPreview.offlineToggle")}
                </Text>
                <Switch
                  value={sandboxGuest.simulateOffline}
                  onValueChange={(v) =>
                    updateSandboxGuest({ simulateOffline: v })
                  }
                  trackColor={{ false: "#D8CBC0", true: PALETTE.caramel }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  {t("devPreview.bannerToggle")}
                </Text>
                <Switch
                  value={sandboxGuest.previewBannerEnabled}
                  onValueChange={(v) =>
                    updateSandboxGuest({ previewBannerEnabled: v })
                  }
                  trackColor={{ false: "#D8CBC0", true: PALETTE.caramel }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {sandboxGuest.previewBannerEnabled ? (
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.bg,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  value={sandboxGuest.previewBannerText}
                  onChangeText={(txt) =>
                    updateSandboxGuest({ previewBannerText: txt })
                  }
                />
              ) : null}

              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  {t("profile.nyMode")}
                </Text>
                <Switch
                  value={newYearMode}
                  disabled={isNewYearForced}
                  onValueChange={setNewYearModeLocal}
                  trackColor={{ false: "#D8CBC0", true: PALETTE.caramel }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  {t("profile.darkTheme")}
                </Text>
                <Switch
                  value={isDark}
                  onValueChange={toggleDarkMode}
                  trackColor={{ false: "#D8CBC0", true: PALETTE.caramel }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  {t("common.language")}
                </Text>
                <LanguageSwitcher compact />
              </View>

              <View style={styles.sandboxCtaRow}>
                <Pressable
                  style={[
                    styles.confettiBtn,
                    {
                      backgroundColor: colors.cardElevated,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={handleTestConfetti}
                >
                  <Sparkles size={15} color={colors.accent} />
                  <Text
                    style={[styles.confettiBtnText, { color: colors.text }]}
                  >
                    {t("devPreview.confettiBtn")}
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.openGuestSandboxBtn,
                    { backgroundColor: PALETTE.evergreen },
                  ]}
                  onPress={() => enterPreview("guest", { sandbox: true })}
                >
                  <Eye size={15} color="#FAF6F0" />
                  <Text style={styles.openGuestSandboxText}>
                    {t("devPreview.openGuestSandboxBtn")}
                  </Text>
                </Pressable>
              </View>
            </View>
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
    width: "100%",
    alignSelf: "center",
    gap: 14,
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
  },
  sub: {
    fontSize: 12,
    marginTop: 2,
  },
  wideRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 16,
  },
  stackCol: {
    gap: 14,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  segment: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: "center",
  },
  segmentText: {
    fontSize: 12,
    fontWeight: "700",
  },
  modeHint: {
    fontSize: 12,
    lineHeight: 17,
  },
  roleLaunchCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  roleLaunchTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  roleLaunchDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  launchPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  launchPillText: {
    color: "#FAF6F0",
    fontSize: 12,
    fontWeight: "700",
  },
  diagRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 3,
  },
  diagLbl: {
    fontSize: 12,
  },
  diagVal: {
    fontSize: 12,
    fontWeight: "700",
  },
  logoutBtn: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
  },
  logoutText: {
    color: PALETTE.danger,
    fontSize: 13,
    fontWeight: "700",
  },
  twoInputsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13,
  },
  stampsBtnRow: {
    flexDirection: "row",
    gap: 8,
  },
  stampBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: "center",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 2,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperVal: {
    fontSize: 14,
    fontWeight: "800",
    minWidth: 42,
    textAlign: "center",
  },
  sandboxCtaRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 6,
  },
  confettiBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  confettiBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  openGuestSandboxBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  openGuestSandboxText: {
    color: "#FAF6F0",
    fontSize: 13,
    fontWeight: "700",
  },
});
