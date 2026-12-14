import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  CreditCard,
  Download,
  Gift,
  Percent,
  Settings,
  TrendingUp,
  Users,
} from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatKzt, PALETTE } from "@/constants/theme";
import {
  fetchOwnerDashboardStats,
  fetchOwnerTransactions,
} from "@/lib/api";
import { exportTransactionsCsv } from "@/lib/csv";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggleButton } from "@/components/ThemeToggleButton";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useResponsive } from "@/hooks/useResponsive";
import type { OwnerDashboardStats } from "@/types/database";

export default function OwnerOverviewScreen() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { isWide, contentMaxWidth, paddingX } = useResponsive();
  const router = useRouter();
  const [stats, setStats] = useState<OwnerDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchOwnerDashboardStats();
      setStats(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleExportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const txs = await fetchOwnerTransactions(1000);
      await exportTransactionsCsv(txs);
    } finally {
      setExporting(false);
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
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            flexShrink: 1,
            paddingRight: 6,
          }}
        >
          <BrandLogo size={32} rounded />
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={1}
          >
            {t("owner.title")}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <LanguageSwitcher compact />
          <ThemeToggleButton size={34} />
          <Pressable
            style={[
              styles.iconBtn,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={handleExportCsv}
            disabled={exporting}
            accessibilityLabel={t("owner.exportCsv")}
          >
            {exporting ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <Download size={16} color={colors.text} />
            )}
          </Pressable>
          <Pressable
            style={[
              styles.iconBtn,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={() => router.push("/(owner)/team")}
            accessibilityLabel={t("ownerTeam.title")}
          >
            <Settings size={16} color={colors.text} />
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
          {/* Responsive KPI Grid: 2x2 on phone, 4-in-a-row on tablet/laptop/desktop */}
          <View style={styles.kpiGrid}>
            {/* 1. Sold 5+1 */}
            <View
              style={[
                styles.kpiCard,
                kpiWidthStyle,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.kpiTopRow}>
                <CreditCard size={18} color={colors.text} />
                <View style={styles.badgeWarm}>
                  <TrendingUp size={12} color={PALETTE.caramel} />
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: colors.text }]}>
                {formatKzt(stats?.paid_kzt ?? 0)}
              </Text>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
                {t("owner.soldLabel")}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
                {t("owner.pieces", { count: stats?.paid_count ?? 0 })}
              </Text>
            </View>

            {/* 2. Given Free */}
            <View
              style={[
                styles.kpiCard,
                kpiWidthStyle,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Gift size={18} color={PALETTE.evergreen} />
                <View style={styles.badgeGreen}>
                  <TrendingUp size={12} color={PALETTE.evergreen} />
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: colors.text }]}>
                {t("owner.pieces", { count: stats?.free_count ?? 0 })}
              </Text>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
                {t("owner.freeLabel")}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
                {t("owner.freeValue", {
                  amount: formatKzt(stats?.free_kzt ?? 0),
                })}
              </Text>
            </View>

            {/* 3. Pending coupons */}
            <View
              style={[
                styles.kpiCard,
                kpiWidthStyle,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Users size={18} color={colors.text} />
                <View style={styles.badgeGreen}>
                  <Text style={styles.badgeGreenText}>
                    {t("owner.activeBadge")}
                  </Text>
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: colors.text }]}>
                {stats?.pending_coupons ?? 0}
              </Text>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
                {t("owner.couponsLabel")}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
                {t("owner.couponsSub")}
              </Text>
            </View>

            {/* 4. Gift share % */}
            <View
              style={[
                styles.kpiCard,
                kpiWidthStyle,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Percent size={18} color={colors.text} />
                <View style={styles.badgeGreen}>
                  <TrendingUp size={12} color={PALETTE.evergreen} />
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: colors.text }]}>
                {stats?.gift_share_percent ?? 0}%
              </Text>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
                {t("owner.giftShareLabel")}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
                {t("owner.giftShareSub")}
              </Text>
            </View>
          </View>

          {/* Popular coffee horizontal bar chart */}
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
                        <View style={[styles.barFill, { width: `${pct}%` }]} />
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

          {/* CSV export button */}
          <Pressable
            style={styles.exportBtn}
            onPress={handleExportCsv}
            disabled={exporting}
          >
            <Download size={17} color="#FAF6F0" />
            <Text style={styles.exportBtnText}>
              {exporting ? t("owner.exporting") : t("owner.exportCsv")}
            </Text>
          </Pressable>
        </ScrollView>
      )}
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
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    maxWidth: 740,
    width: "100%",
    alignSelf: "center",
  },
  title: {
    fontSize: 17,
    fontWeight: "800",
    flexShrink: 1,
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
    paddingHorizontal: 20,
    paddingBottom: 32,
    maxWidth: 520,
    width: "100%",
    alignSelf: "center",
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
    padding: 16,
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
    fontSize: 20,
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
  },
  chartCard: {
    marginTop: 16,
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
  exportBtn: {
    marginTop: 16,
    backgroundColor: PALETTE.espresso,
    borderRadius: 16,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  exportBtnText: {
    color: "#FAF6F0",
    fontSize: 15,
    fontWeight: "700",
  },
});
