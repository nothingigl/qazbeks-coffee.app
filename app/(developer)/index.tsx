import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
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
  Activity,
  AlertTriangle,
  Coffee,
  CreditCard,
  Eye,
  Gift,
  LogOut,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useDevPreview } from "@/contexts/DevPreviewContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useResponsive } from "@/hooks/useResponsive";
import { formatKzt, PALETTE } from "@/constants/theme";
import { devResetLoyaltyData, fetchDevOverviewStats } from "@/lib/api";
import { BrandLogo } from "@/components/BrandLogo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggleButton } from "@/components/ThemeToggleButton";
import type { DevOverviewStats } from "@/types/database";

export default function DeveloperOverviewScreen() {
  const { profile, signOut } = useAuth();
  const { enterPreview } = useDevPreview();
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const { isWide, contentMaxWidth, paddingX } = useResponsive();
  const router = useRouter();

  const [stats, setStats] = useState<DevOverviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Selective/full reset controls
  const [resetTransactions, setResetTransactions] = useState(true);
  const [resetFreeCups, setResetFreeCups] = useState(true);
  const [resetStamps, setResetStamps] = useState(true);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [confirmWord, setConfirmWord] = useState("");
  const [resetting, setResetting] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchDevOverviewStats();
      setStats(data);
    } catch (e: any) {
      setError(e?.message ?? t("dev.errLoad"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
  };

  const hasAnyResetSelected =
    resetTransactions || resetFreeCups || resetStamps;
  const normalizedConfirm = confirmWord.trim().toUpperCase();
  const isConfirmValid =
    normalizedConfirm === "RESET" ||
    normalizedConfirm === "СБРОС" ||
    normalizedConfirm === "ЖОЮ";

  const handleConfirmReset = async () => {
    if (!hasAnyResetSelected || !isConfirmValid || resetting) return;
    setResetting(true);
    setError(null);
    setSuccessBanner(null);
    try {
      const res = await devResetLoyaltyData({
        resetTransactions,
        resetFreeCups,
        resetStamps,
      });
      setResetModalOpen(false);
      setConfirmWord("");
      await load();
      setSuccessBanner(
        t("devReset.okSuccess", {
          txs: res.deleted_transactions,
          cards: res.updated_cards,
        })
      );
    } catch (e: any) {
      setError(e?.message ?? t("devReset.errFailed"));
    } finally {
      setResetting(false);
    }
  };

  const maxDrinkCount = Math.max(
    1,
    ...(stats?.popular_drinks ?? []).map((d) => d.count)
  );

  const kpiWidthStyle = isWide ? { width: "23.5%" as const } : undefined;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.header,
          { maxWidth: contentMaxWidth, paddingHorizontal: paddingX },
        ]}
      >
        <View style={styles.headerLeft}>
          <BrandLogo size={34} rounded />
          <View style={{ flexShrink: 1 }}>
            <Text
              style={[styles.title, { color: colors.text }]}
              numberOfLines={1}
            >
              {t("dev.title")}
            </Text>
            <Text
              style={[styles.subtitle, { color: colors.textMuted }]}
              numberOfLines={1}
            >
              {profile?.email ?? ""}
            </Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          <LanguageSwitcher compact />
          <ThemeToggleButton size={34} />
          <Pressable
            style={[
              styles.iconBtn,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={handleSignOut}
            accessibilityLabel={t("common.signOut")}
          >
            <LogOut size={16} color={colors.danger} />
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { maxWidth: contentMaxWidth, paddingHorizontal: paddingX },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
            />
          }
        >
          {error ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerSoft },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {error}
              </Text>
            </View>
          ) : null}

          {successBanner ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.evergreenSoft },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.evergreen }]}>
                {successBanner}
              </Text>
            </View>
          ) : null}

          {/* Quick Role Preview Bar */}
          <View
            style={[
              styles.previewCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.sectionHeader}>
              <Eye size={17} color={colors.accent} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("dev.quickPreviewTitle")}
              </Text>
            </View>
            <Text style={[styles.previewHint, { color: colors.textMuted }]}>
              {t("dev.quickPreviewSub")}
            </Text>
            <View style={styles.previewBtnRow}>
              <Pressable
                style={[
                  styles.previewBtn,
                  {
                    backgroundColor: isDark
                      ? colors.accent
                      : PALETTE.espresso,
                  },
                ]}
                onPress={() => enterPreview("guest", { sandbox: true })}
              >
                <Text style={styles.previewBtnText}>{t("common.guest")}</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.previewBtn,
                  {
                    backgroundColor: isDark
                      ? colors.accent
                      : PALETTE.espresso,
                  },
                ]}
                onPress={() => enterPreview("barista", { sandbox: true })}
              >
                <Text style={styles.previewBtnText}>{t("common.barista")}</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.previewBtn,
                  {
                    backgroundColor: isDark
                      ? colors.accent
                      : PALETTE.espresso,
                  },
                ]}
                onPress={() => enterPreview("owner", { sandbox: true })}
              >
                <Text style={styles.previewBtnText}>{t("common.owner")}</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.previewBtn,
                  { backgroundColor: PALETTE.evergreen },
                ]}
                onPress={() => router.push("/(developer)/preview")}
              >
                <Sparkles size={13} color="#FAF6F0" />
                <Text style={styles.previewBtnText}>
                  {t("dev.sandboxBtn")}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Participant KPI Grid */}
          <View style={styles.kpiGrid}>
            <View
              style={[
                styles.kpiCard,
                kpiWidthStyle,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Users size={18} color={colors.accent} />
                <View style={styles.badgeWarm}>
                  <Text style={styles.badgeWarmText}>
                    {t("dev.totalBadge")}
                  </Text>
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: colors.text }]}>
                {stats?.total_users ?? 0}
              </Text>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
                {t("dev.totalParticipants")}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
                {t("dev.rolesBreakdown", {
                  guests: stats?.guests_count ?? 0,
                  baristas: stats?.baristas_count ?? 0,
                  owners: stats?.owners_count ?? 0,
                })}
              </Text>
            </View>

            <View
              style={[
                styles.kpiCard,
                kpiWidthStyle,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.kpiTopRow}>
                <UserCheck size={18} color={PALETTE.evergreen} />
                <View style={styles.badgeGreen}>
                  <Text style={styles.badgeGreenText}>
                    +{stats?.new_users_7d ?? 0}
                  </Text>
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: colors.text }]}>
                {stats?.onboarded_guests_count ?? 0}
              </Text>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
                {t("dev.onboardedLabel")}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
                {t("dev.newUsersSub", {
                  today: stats?.new_users_today ?? 0,
                  week: stats?.new_users_7d ?? 0,
                })}
              </Text>
            </View>

            <View
              style={[
                styles.kpiCard,
                kpiWidthStyle,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Activity size={18} color={colors.accent} />
                <View style={styles.badgeGreen}>
                  <Text style={styles.badgeGreenText}>30d</Text>
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: colors.text }]}>
                {stats?.active_guests_total ?? 0}
              </Text>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
                {t("dev.activeParticipants")}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
                {t("dev.activeSub", {
                  d7: stats?.active_guests_7d ?? 0,
                  d30: stats?.active_guests_30d ?? 0,
                })}
              </Text>
            </View>

            <View
              style={[
                styles.kpiCard,
                kpiWidthStyle,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Gift size={18} color={PALETTE.evergreen} />
                <View style={styles.badgeWarm}>
                  <Text style={styles.badgeWarmText}>5+1</Text>
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: colors.text }]}>
                {stats?.pending_coupons ?? 0}
              </Text>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
                {t("dev.pendingCoupons")}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
                {t("dev.stampsOnCards", {
                  count: stats?.total_stamps_on_cards ?? 0,
                })}
              </Text>
            </View>
          </View>

          {/* Program & Menu Summary Card */}
          <View
            style={[
              styles.summaryCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.chartTitle, { color: colors.text }]}>
              {t("dev.programSummaryTitle")}
            </Text>
            <View style={styles.summaryRow}>
              <View
                style={[
                  styles.summaryTile,
                  {
                    backgroundColor: colors.cardElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <CreditCard size={16} color={colors.accent} />
                <Text style={[styles.summaryVal, { color: colors.text }]}>
                  {stats?.paid_count ?? 0}
                </Text>
                <Text style={[styles.summaryLbl, { color: colors.textMuted }]}>
                  {t("dev.paidCupsLabel")}
                </Text>
                <Text
                  style={[styles.summarySub, { color: colors.textSecondary }]}
                >
                  {formatKzt(stats?.paid_kzt ?? 0)}
                </Text>
              </View>

              <View
                style={[
                  styles.summaryTile,
                  {
                    backgroundColor: colors.cardElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Gift size={16} color={PALETTE.evergreen} />
                <Text style={[styles.summaryVal, { color: colors.text }]}>
                  {stats?.free_count ?? 0}
                </Text>
                <Text style={[styles.summaryLbl, { color: colors.textMuted }]}>
                  {t("dev.freeCupsLabel")}
                </Text>
                <Text
                  style={[styles.summarySub, { color: colors.textSecondary }]}
                >
                  {formatKzt(stats?.free_kzt ?? 0)}
                </Text>
              </View>

              <View
                style={[
                  styles.summaryTile,
                  {
                    backgroundColor: colors.cardElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Coffee size={16} color={colors.accent} />
                <Text style={[styles.summaryVal, { color: colors.text }]}>
                  {stats?.active_drinks ?? 0} / {stats?.total_drinks ?? 0}
                </Text>
                <Text style={[styles.summaryLbl, { color: colors.textMuted }]}>
                  {t("dev.menuCountLabel")}
                </Text>
                <Text
                  style={[styles.summarySub, { color: colors.textSecondary }]}
                >
                  {t("dev.eligibleCountSub", {
                    count: stats?.eligible_drinks ?? 0,
                  })}
                </Text>
              </View>
            </View>
          </View>

          {/* Popular drinks bar chart */}
          <View
            style={[
              styles.chartCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.chartTitle, { color: colors.text }]}>
              {t("owner.popularTitle")}
            </Text>

            {(stats?.popular_drinks ?? []).length === 0 ? (
              <Text style={[styles.emptyChart, { color: colors.textMuted }]}>
                {t("owner.popularEmpty")}
              </Text>
            ) : (
              <View style={styles.barsWrap}>
                {(stats?.popular_drinks ?? []).map((item) => {
                  const pct = Math.max(
                    8,
                    Math.round((item.count / maxDrinkCount) * 100)
                  );
                  return (
                    <View key={item.drink_name} style={styles.barRow}>
                      <Text
                        style={[
                          styles.barLabel,
                          isWide && { width: 150 },
                          { color: colors.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        {item.drink_name}
                      </Text>
                      <View style={styles.barTrack}>
                        <View
                          style={[styles.barFill, { width: `${pct}%` }]}
                        />
                      </View>
                      <Text style={[styles.barCount, { color: colors.text }]}>
                        {item.count}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Danger Zone: Selective / Full Reset */}
          <View
            style={[
              styles.dangerCard,
              { backgroundColor: colors.card, borderColor: colors.danger },
            ]}
          >
            <View style={styles.sectionHeader}>
              <AlertTriangle size={18} color={colors.danger} />
              <Text style={[styles.sectionTitle, { color: colors.danger }]}>
                {t("devReset.title")}
              </Text>
            </View>
            <Text style={[styles.previewHint, { color: colors.textSecondary }]}>
              {t("devReset.desc")}
            </Text>

            <View
              style={[
                styles.safeNoteBox,
                { backgroundColor: colors.evergreenSoft },
              ]}
            >
              <Text style={[styles.safeNoteText, { color: colors.evergreen }]}>
                {t("devReset.safeNote")}
              </Text>
            </View>

            {/* Quick presets */}
            <View style={styles.presetRow}>
              <Pressable
                style={[
                  styles.presetChip,
                  {
                    backgroundColor:
                      resetTransactions && resetFreeCups && resetStamps
                        ? colors.danger
                        : colors.cardElevated,
                    borderColor:
                      resetTransactions && resetFreeCups && resetStamps
                        ? colors.danger
                        : colors.border,
                  },
                ]}
                onPress={() => {
                  setResetTransactions(true);
                  setResetFreeCups(true);
                  setResetStamps(true);
                }}
              >
                <Text
                  style={[
                    styles.presetText,
                    {
                      color:
                        resetTransactions && resetFreeCups && resetStamps
                          ? "#FAF6F0"
                          : colors.textSecondary,
                    },
                  ]}
                >
                  {t("devReset.presetAll")}
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.presetChip,
                  {
                    backgroundColor:
                      resetTransactions && !resetFreeCups && !resetStamps
                        ? colors.danger
                        : colors.cardElevated,
                    borderColor:
                      resetTransactions && !resetFreeCups && !resetStamps
                        ? colors.danger
                        : colors.border,
                  },
                ]}
                onPress={() => {
                  setResetTransactions(true);
                  setResetFreeCups(false);
                  setResetStamps(false);
                }}
              >
                <Text
                  style={[
                    styles.presetText,
                    {
                      color:
                        resetTransactions && !resetFreeCups && !resetStamps
                          ? "#FAF6F0"
                          : colors.textSecondary,
                    },
                  ]}
                >
                  {t("devReset.presetSales")}
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.presetChip,
                  {
                    backgroundColor:
                      !resetTransactions && resetFreeCups && !resetStamps
                        ? colors.danger
                        : colors.cardElevated,
                    borderColor:
                      !resetTransactions && resetFreeCups && !resetStamps
                        ? colors.danger
                        : colors.border,
                  },
                ]}
                onPress={() => {
                  setResetTransactions(false);
                  setResetFreeCups(true);
                  setResetStamps(false);
                }}
              >
                <Text
                  style={[
                    styles.presetText,
                    {
                      color:
                        !resetTransactions && resetFreeCups && !resetStamps
                          ? "#FAF6F0"
                          : colors.textSecondary,
                    },
                  ]}
                >
                  {t("devReset.presetCoupons")}
                </Text>
              </Pressable>
            </View>

            {/* Granular switches */}
            <View style={styles.resetOptionRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.resetOptionTitle, { color: colors.text }]}>
                  {t("devReset.optSalesTitle")}
                </Text>
                <Text
                  style={[styles.resetOptionSub, { color: colors.textMuted }]}
                >
                  {t("devReset.optSalesSub")}
                </Text>
              </View>
              <Switch
                value={resetTransactions}
                onValueChange={setResetTransactions}
                trackColor={{ false: "#D8CBC0", true: PALETTE.danger }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View
              style={[styles.resetDivider, { backgroundColor: colors.border }]}
            />

            <View style={styles.resetOptionRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.resetOptionTitle, { color: colors.text }]}>
                  {t("devReset.optCouponsTitle")}
                </Text>
                <Text
                  style={[styles.resetOptionSub, { color: colors.textMuted }]}
                >
                  {t("devReset.optCouponsSub")}
                </Text>
              </View>
              <Switch
                value={resetFreeCups}
                onValueChange={setResetFreeCups}
                trackColor={{ false: "#D8CBC0", true: PALETTE.danger }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View
              style={[styles.resetDivider, { backgroundColor: colors.border }]}
            />

            <View style={styles.resetOptionRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.resetOptionTitle, { color: colors.text }]}>
                  {t("devReset.optStampsTitle")}
                </Text>
                <Text
                  style={[styles.resetOptionSub, { color: colors.textMuted }]}
                >
                  {t("devReset.optStampsSub")}
                </Text>
              </View>
              <Switch
                value={resetStamps}
                onValueChange={setResetStamps}
                trackColor={{ false: "#D8CBC0", true: PALETTE.danger }}
                thumbColor="#FFFFFF"
              />
            </View>

            <Pressable
              style={[
                styles.resetCtaBtn,
                {
                  backgroundColor: colors.danger,
                  opacity: hasAnyResetSelected ? 1 : 0.45,
                },
              ]}
              disabled={!hasAnyResetSelected}
              onPress={() => {
                setConfirmWord("");
                setResetModalOpen(true);
              }}
            >
              <Trash2 size={16} color="#FAF6F0" />
              <Text style={styles.resetCtaText}>{t("devReset.ctaBtn")}</Text>
            </Pressable>
          </View>
        </ScrollView>
      )}

      {/* 2-step Reset Confirmation Modal */}
      <Modal
        visible={resetModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => !resetting && setResetModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.sectionHeader}>
              <AlertTriangle size={20} color={colors.danger} />
              <Text style={[styles.modalTitle, { color: colors.danger }]}>
                {t("devReset.modalTitle")}
              </Text>
            </View>

            <Text style={[styles.modalWarn, { color: colors.textSecondary }]}>
              {t("devReset.modalWarn")}
            </Text>

            <View
              style={[
                styles.modalSummaryList,
                {
                  backgroundColor: colors.dangerSoft,
                  borderColor: colors.danger,
                },
              ]}
            >
              {resetTransactions ? (
                <Text style={[styles.modalBullet, { color: colors.danger }]}>
                  • {t("devReset.optSalesTitle")}
                </Text>
              ) : null}
              {resetFreeCups ? (
                <Text style={[styles.modalBullet, { color: colors.danger }]}>
                  • {t("devReset.optCouponsTitle")}
                </Text>
              ) : null}
              {resetStamps ? (
                <Text style={[styles.modalBullet, { color: colors.danger }]}>
                  • {t("devReset.optStampsTitle")}
                </Text>
              ) : null}
            </View>

            <Text style={[styles.confirmPrompt, { color: colors.text }]}>
              {t("devReset.modalTypePrompt")}
            </Text>
            <TextInput
              style={[
                styles.confirmInput,
                {
                  backgroundColor: colors.bg,
                  borderColor: isConfirmValid ? colors.danger : colors.border,
                  color: colors.text,
                },
              ]}
              value={confirmWord}
              onChangeText={setConfirmWord}
              placeholder="RESET / СБРОС"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
            />

            <View style={styles.modalActions}>
              <Pressable
                style={[
                  styles.modalCancelBtn,
                  {
                    backgroundColor: colors.cardElevated,
                    borderColor: colors.border,
                  },
                ]}
                disabled={resetting}
                onPress={() => setResetModalOpen(false)}
              >
                <Text style={[styles.modalCancelText, { color: colors.text }]}>
                  {t("common.cancel")}
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalConfirmBtn,
                  {
                    backgroundColor: colors.danger,
                    opacity: isConfirmValid && !resetting ? 1 : 0.45,
                  },
                ]}
                disabled={!isConfirmValid || resetting}
                onPress={handleConfirmReset}
              >
                {resetting ? (
                  <ActivityIndicator size="small" color="#FAF6F0" />
                ) : (
                  <Text style={styles.modalConfirmText}>
                    {t("devReset.modalConfirmBtn")}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 12,
    paddingBottom: 12,
    width: "100%",
    alignSelf: "center",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
    paddingRight: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
  },
  subtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingBottom: 32,
    width: "100%",
    alignSelf: "center",
    gap: 14,
  },
  errorBox: {
    padding: 12,
    borderRadius: 12,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "600",
  },
  previewCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 8,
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
  previewHint: {
    fontSize: 12,
    lineHeight: 17,
  },
  previewBtnRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  previewBtn: {
    flexGrow: 1,
    flexBasis: "22%",
    minWidth: 110,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  previewBtnText: {
    color: "#FAF6F0",
    fontSize: 13,
    fontWeight: "700",
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  kpiCard: {
    width: "48%",
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
  },
  kpiTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  badgeWarm: {
    backgroundColor: "rgba(200, 125, 75, 0.16)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeWarmText: {
    color: PALETTE.caramel,
    fontSize: 10,
    fontWeight: "700",
  },
  badgeGreen: {
    backgroundColor: "rgba(45, 106, 79, 0.14)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeGreenText: {
    color: PALETTE.evergreen,
    fontSize: 10,
    fontWeight: "700",
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: "800",
  },
  kpiLabel: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "600",
  },
  kpiSub: {
    marginTop: 2,
    fontSize: 11,
    lineHeight: 15,
  },
  summaryCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
  },
  summaryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  summaryTile: {
    flexGrow: 1,
    flexBasis: "30%",
    minWidth: 110,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  summaryVal: {
    fontSize: 17,
    fontWeight: "800",
    marginTop: 4,
  },
  summaryLbl: {
    fontSize: 11,
    fontWeight: "600",
  },
  summarySub: {
    fontSize: 12,
    fontWeight: "700",
  },
  chartCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 14,
  },
  emptyChart: {
    fontSize: 13,
    paddingVertical: 10,
  },
  barsWrap: {
    gap: 12,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  barLabel: {
    width: 105,
    fontSize: 12,
    fontWeight: "600",
  },
  barTrack: {
    flex: 1,
    height: 14,
    backgroundColor: "rgba(200, 125, 75, 0.14)",
    borderRadius: 7,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    backgroundColor: PALETTE.caramel,
    borderRadius: 7,
  },
  barCount: {
    width: 32,
    textAlign: "right",
    fontSize: 12,
    fontWeight: "700",
  },
  dangerCard: {
    borderRadius: 22,
    borderWidth: 1.5,
    padding: 16,
    gap: 10,
  },
  safeNoteBox: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  safeNoteText: {
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 17,
  },
  presetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  presetChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  presetText: {
    fontSize: 12,
    fontWeight: "700",
  },
  resetOptionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  resetOptionTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  resetOptionSub: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },
  resetDivider: {
    height: 1,
  },
  resetCtaBtn: {
    marginTop: 6,
    borderRadius: 14,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  resetCtaText: {
    color: "#FAF6F0",
    fontSize: 14,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(20, 15, 13, 0.62)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
    flexShrink: 1,
  },
  modalWarn: {
    fontSize: 13,
    lineHeight: 18,
  },
  modalSummaryList: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 5,
  },
  modalBullet: {
    fontSize: 13,
    fontWeight: "700",
  },
  confirmPrompt: {
    fontSize: 12,
    fontWeight: "700",
  },
  confirmInput: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: "700",
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  modalCancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 13,
    paddingVertical: 12,
    alignItems: "center",
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: "700",
  },
  modalConfirmBtn: {
    flex: 1,
    borderRadius: 13,
    paddingVertical: 12,
    alignItems: "center",
  },
  modalConfirmText: {
    color: "#FAF6F0",
    fontSize: 14,
    fontWeight: "700",
  },
});
