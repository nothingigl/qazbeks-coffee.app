import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Coffee, Gift, RotateCcw } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useDevPreview } from "@/contexts/DevPreviewContext";
import { formatDateTimeAlmaty, PALETTE } from "@/constants/theme";
import { fetchGuestTransactions } from "@/lib/api";
import { BrandLogo } from "@/components/BrandLogo";
import type { GuestTransaction } from "@/types/database";

export default function GuestHistoryScreen() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { sandboxMode, impersonatedUser } = useDevPreview();
  const [items, setItems] = useState<GuestTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchGuestTransactions();
      setItems(data);
    } finally {
      setLoading(false);
    }
  }, [sandboxMode, impersonatedUser?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <BrandLogo size={38} rounded />
          <View>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("history.title")}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {t("history.subtitle")}
            </Text>
          </View>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
            />
          }
        >
          {items.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Coffee size={32} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {t("history.emptyTitle")}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                {t("history.emptySub")}
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.listCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              {items.map((tx, idx) => {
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
                      tx.is_reverted && { opacity: 0.5 },
                    ]}
                  >
                    <View
                      style={[
                        styles.iconCircle,
                        {
                          backgroundColor: tx.is_reverted
                            ? colors.cardElevated
                            : isFree
                            ? "rgba(45, 106, 79, 0.16)"
                            : "rgba(200, 125, 75, 0.16)",
                        },
                      ]}
                    >
                      {tx.is_reverted ? (
                        <RotateCcw size={18} color={colors.textMuted} />
                      ) : isFree ? (
                        <Gift size={18} color={PALETTE.evergreen} />
                      ) : (
                        <Coffee size={18} color={PALETTE.caramel} />
                      )}
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={[styles.drinkName, { color: colors.text }]}>
                        {tx.drink_name}
                      </Text>
                      <Text style={[styles.meta, { color: colors.textMuted }]}>
                        {formatDateTimeAlmaty(tx.created_at)}
                        {tx.is_reverted ? t("history.revertedSuffix") : ""}
                      </Text>
                    </View>

                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        style={[
                          styles.badgeText,
                          {
                            color: tx.is_reverted
                              ? colors.textMuted
                              : isFree
                              ? PALETTE.evergreen
                              : PALETTE.caramel,
                          },
                        ]}
                      >
                        {tx.is_reverted
                          ? t("history.revertedTag")
                          : isFree
                          ? "🎁 0 ₸"
                          : t("loyalty.stampPlus")}
                      </Text>
                      {tx.triggered_free_cup && !tx.is_reverted ? (
                        <Text style={styles.unlockedNote}>
                          {t("history.unlockedSixth")}
                        </Text>
                      ) : null}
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
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    maxWidth: 820,
    width: "100%",
    alignSelf: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    maxWidth: 820,
    width: "100%",
    alignSelf: "center",
  },
  emptyCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 28,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 4,
  },
  emptySub: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  listCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  drinkName: {
    fontSize: 15,
    fontWeight: "600",
  },
  meta: {
    fontSize: 12,
    marginTop: 2,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: "700",
  },
  unlockedNote: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "700",
    color: PALETTE.evergreen,
  },
});
