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
import { Coffee, Gift, LogOut, RotateCcw } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { formatTimeAlmaty } from "@/constants/theme";
import { fetchBaristaShiftTransactions } from "@/lib/api";
import { ThemeToggleButton } from "@/components/ThemeToggleButton";
import { BrandLogo } from "@/components/BrandLogo";
import { useResponsive } from "@/hooks/useResponsive";
import type { BaristaShiftTransaction } from "@/types/database";

/**
 * Barista Shift tab:
 * Shows today's operations (without financial analytics or guest contact info)
 * with full Light & Dark theme support.
 */
export default function BaristaShiftScreen() {
  const { signOut } = useAuth();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { isWide, paddingX } = useResponsive();
  const router = useRouter();
  const [rows, setRows] = useState<BaristaShiftTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchBaristaShiftTransactions();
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

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
  };

  const activeRows = rows.filter((r) => !r.is_reverted);
  const stampsToday = activeRows.filter((r) => r.type === "paid").length;
  const freeToday = activeRows.filter((r) => r.type === "free_redeem").length;
  const maxW = isWide ? 900 : 560;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.header,
          { maxWidth: maxW, width: "100%", alignSelf: "center", paddingHorizontal: paddingX },
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <BrandLogo size={36} rounded />
          <View>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("shift.title")}
            </Text>
            <Text style={[styles.sub, { color: colors.textMuted }]}>
              {t("shift.sub", { stamps: stampsToday, free: freeToday })}
            </Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <ThemeToggleButton size={36} />
          <Pressable
            style={[
              styles.logoutBtn,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={handleSignOut}
          >
            <LogOut size={16} color={colors.danger} />
            <Text style={[styles.logoutText, { color: colors.danger }]}>
              {t("common.signOut")}
            </Text>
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
            { maxWidth: maxW, width: "100%", alignSelf: "center", paddingHorizontal: paddingX },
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
          {rows.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Coffee size={28} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {t("shift.emptyTitle")}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                {t("shift.emptySub")}
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.listCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              {rows.map((tx, idx) => {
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
                            ? colors.evergreenSoft
                            : "rgba(200, 125, 75, 0.16)",
                        },
                      ]}
                    >
                      {tx.is_reverted ? (
                        <RotateCcw size={16} color={colors.textMuted} />
                      ) : isFree ? (
                        <Gift size={16} color={colors.evergreen} />
                      ) : (
                        <Coffee size={16} color={colors.accent} />
                      )}
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={[styles.drinkName, { color: colors.text }]}>
                        {tx.drink_name}
                      </Text>
                      <Text style={[styles.meta, { color: colors.textMuted }]}>
                        {tx.guest_name} ({tx.card_code}) ·{" "}
                        {t("shift.baristaPrefix", { name: tx.barista_name })}
                      </Text>
                    </View>

                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        style={[
                          styles.typeTag,
                          {
                            color: tx.is_reverted
                              ? colors.textMuted
                              : isFree
                              ? colors.evergreen
                              : colors.accent,
                          },
                        ]}
                      >
                        {tx.is_reverted
                          ? t("history.revertedTag")
                          : isFree
                          ? t("loyalty.sixthShort")
                          : t("loyalty.stampPlus")}
                      </Text>
                      <Text style={[styles.time, { color: colors.textMuted }]}>
                        {formatTimeAlmaty(tx.created_at)}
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
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
  },
  sub: {
    fontSize: 13,
    marginTop: 3,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: "600",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 28,
  },
  emptyCard: {
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  emptySub: {
    fontSize: 13,
    textAlign: "center",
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
    paddingVertical: 14,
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
    fontSize: 12,
    marginTop: 2,
  },
  typeTag: {
    fontSize: 12,
    fontWeight: "700",
  },
  time: {
    fontSize: 11,
    marginTop: 2,
  },
});
