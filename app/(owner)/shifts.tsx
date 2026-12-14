import React, { useCallback, useEffect, useMemo, useState } from "react";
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
import { Coffee, Download, Gift, RotateCcw } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  formatDateTimeAlmaty,
  formatKzt,
  PALETTE,
} from "@/constants/theme";
import { fetchOwnerTransactions } from "@/lib/api";
import { exportTransactionsCsv } from "@/lib/csv";
import { BrandLogo } from "@/components/BrandLogo";
import { useResponsive } from "@/hooks/useResponsive";
import type { OwnerTransaction } from "@/types/database";

type LedgerFilter = "all" | "paid" | "free_redeem";

/**
 * Owner Shifts / Ledger tab:
 * Full transaction journal with barista name & type (paid / free_redeem)
 * for reconciliation with the POS Z-report.
 */
export default function OwnerShiftsScreen() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { isWide, paddingX } = useResponsive();
  const [rows, setRows] = useState<OwnerTransaction[]>([]);
  const [filter, setFilter] = useState<LedgerFilter>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchOwnerTransactions(300);
      setRows(data);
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

  const filtered = useMemo(() => {
    if (filter === "all") return rows;
    return rows.filter((r) => r.type === filter);
  }, [rows, filter]);

  const maxW = isWide ? 960 : 540;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.header,
          { maxWidth: maxW, paddingHorizontal: paddingX },
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <BrandLogo size={36} rounded />
          <View>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("ownerShifts.title")}
            </Text>
            <Text style={[styles.sub, { color: colors.textMuted }]}>
              {t("ownerShifts.sub")}
            </Text>
          </View>
        </View>
        <Pressable
          style={[
            styles.exportIconBtn,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          onPress={() => exportTransactionsCsv(filtered)}
        >
          <Download size={18} color={colors.text} />
        </Pressable>
      </View>

      {/* Filter pills */}
      <View
        style={[
          styles.filterRow,
          { maxWidth: maxW, paddingHorizontal: paddingX },
        ]}
      >
        {(
          [
            { key: "all", label: t("ownerShifts.filterAll") },
            { key: "paid", label: t("ownerShifts.filterPaid") },
            { key: "free_redeem", label: t("ownerShifts.filterFree") },
          ] as { key: LedgerFilter; label: string }[]
        ).map((item) => {
          const active = filter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              style={[
                styles.filterPill,
                {
                  backgroundColor: active ? PALETTE.espresso : colors.card,
                  borderColor: active ? PALETTE.espresso : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: active ? "#FAF6F0" : colors.textSecondary },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { maxWidth: maxW, paddingHorizontal: paddingX },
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
          {filtered.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                {t("ownerShifts.empty")}
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.listCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              {filtered.map((tx, idx) => {
                const isFree = tx.type === "free_redeem";
                return (
                  <View
                    key={tx.id}
                    style={[
                      styles.row,
                      idx > 0 && {
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                      },
                      tx.is_reverted && { opacity: 0.45 },
                    ]}
                  >
                    <View
                      style={[
                        styles.iconCircle,
                        {
                          backgroundColor: tx.is_reverted
                            ? colors.cardElevated
                            : isFree
                            ? "rgba(45, 106, 79, 0.14)"
                            : "rgba(200, 125, 75, 0.14)",
                        },
                      ]}
                    >
                      {tx.is_reverted ? (
                        <RotateCcw size={16} color={colors.textMuted} />
                      ) : isFree ? (
                        <Gift size={16} color={PALETTE.evergreen} />
                      ) : (
                        <Coffee size={16} color={PALETTE.caramel} />
                      )}
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={[styles.drinkName, { color: colors.text }]}>
                        {tx.drink_name}
                      </Text>
                      <Text style={[styles.meta, { color: colors.textMuted }]}>
                        {t("shift.baristaPrefix", { name: tx.barista_name })} ·{" "}
                        {tx.guest_name} ({tx.card_code})
                      </Text>
                      <Text style={[styles.meta, { color: colors.textMuted }]}>
                        {formatDateTimeAlmaty(tx.created_at)}
                        {tx.is_reverted ? t("history.revertedSuffix") : ""}
                      </Text>
                    </View>

                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        style={[
                          styles.amount,
                          {
                            color: isFree ? PALETTE.evergreen : colors.text,
                          },
                        ]}
                      >
                        {formatKzt(tx.price_kzt)}
                      </Text>
                      <Text
                        style={[
                          styles.typeBadge,
                          {
                            color: isFree ? PALETTE.evergreen : PALETTE.caramel,
                          },
                        ]}
                      >
                        {isFree ? "free_redeem" : "paid"}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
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
    paddingBottom: 10,
    maxWidth: 520,
    width: "100%",
    alignSelf: "center",
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
  },
  sub: {
    fontSize: 13,
    marginTop: 2,
  },
  exportIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 12,
    maxWidth: 520,
    width: "100%",
    alignSelf: "center",
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12,
    fontWeight: "700",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    maxWidth: 520,
    width: "100%",
    alignSelf: "center",
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
  },
  listCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  drinkName: {
    fontSize: 14,
    fontWeight: "700",
  },
  meta: {
    fontSize: 11,
    marginTop: 2,
  },
  amount: {
    fontSize: 14,
    fontWeight: "700",
  },
  typeBadge: {
    fontSize: 11,
    fontWeight: "700",
    marginTop: 2,
  },
});
