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
import { formatTimeAlmaty, PALETTE } from "@/constants/theme";
import { fetchBaristaShiftTransactions } from "@/lib/api";
import type { BaristaShiftTransaction } from "@/types/database";

/**
 * Barista Shift tab:
 * Shows today's operations (without financial analytics or guest contact info).
 */
export default function BaristaShiftScreen() {
  const { signOut } = useAuth();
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

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Смена сегодня</Text>
          <Text style={styles.sub}>
            Штампов: {stampsToday} · Подарков 6-я: {freeToday}
          </Text>
        </View>
        <Pressable style={styles.logoutBtn} onPress={handleSignOut}>
          <LogOut size={16} color="#E8A5A5" />
          <Text style={styles.logoutText}>Выйти</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={PALETTE.caramelLight} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={PALETTE.caramelLight}
            />
          }
        >
          {rows.length === 0 ? (
            <View style={styles.emptyCard}>
              <Coffee size={28} color="#8A796F" />
              <Text style={styles.emptyTitle}>Операций за сегодня нет</Text>
              <Text style={styles.emptySub}>
                Все начисленные штампы и выданные 6-е чашки появятся здесь
              </Text>
            </View>
          ) : (
            <View style={styles.listCard}>
              {rows.map((tx, idx) => {
                const isFree = tx.type === "free_redeem";
                return (
                  <View
                    key={tx.id}
                    style={[
                      styles.row,
                      idx > 0 && styles.rowBorder,
                      tx.is_reverted && { opacity: 0.45 },
                    ]}
                  >
                    <View
                      style={[
                        styles.iconCircle,
                        {
                          backgroundColor: tx.is_reverted
                            ? "#382A24"
                            : isFree
                            ? "rgba(45, 106, 79, 0.35)"
                            : "rgba(200, 125, 75, 0.25)",
                        },
                      ]}
                    >
                      {tx.is_reverted ? (
                        <RotateCcw size={16} color="#9A897E" />
                      ) : isFree ? (
                        <Gift size={16} color="#7AD1A5" />
                      ) : (
                        <Coffee size={16} color={PALETTE.caramelLight} />
                      )}
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.drinkName}>{tx.drink_name}</Text>
                      <Text style={styles.meta}>
                        {tx.guest_name} ({tx.card_code}) · Бариста:{" "}
                        {tx.barista_name}
                      </Text>
                    </View>

                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        style={[
                          styles.typeTag,
                          {
                            color: tx.is_reverted
                              ? "#9A897E"
                              : isFree
                              ? "#7AD1A5"
                              : PALETTE.caramelLight,
                          },
                        ]}
                      >
                        {tx.is_reverted
                          ? "Отмена"
                          : isFree
                          ? "🎁 6-я"
                          : "+1 штамп"}
                      </Text>
                      <Text style={styles.time}>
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
    backgroundColor: PALETTE.espresso,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    maxWidth: 500,
    width: "100%",
    alignSelf: "center",
  },
  title: {
    color: "#FAF6F0",
    fontSize: 21,
    fontWeight: "800",
  },
  sub: {
    color: "#A9988E",
    fontSize: 13,
    marginTop: 3,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: PALETTE.espressoSecondary,
    borderWidth: 1,
    borderColor: "#46372F",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  logoutText: {
    color: "#E8A5A5",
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
    maxWidth: 500,
    width: "100%",
    alignSelf: "center",
  },
  emptyCard: {
    backgroundColor: PALETTE.espressoSecondary,
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#3D2F28",
  },
  emptyTitle: {
    color: "#FAF6F0",
    fontSize: 16,
    fontWeight: "700",
  },
  emptySub: {
    color: "#9A897E",
    fontSize: 13,
    textAlign: "center",
  },
  listCard: {
    backgroundColor: PALETTE.espressoSecondary,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#3D2F28",
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: "#3A2C25",
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  drinkName: {
    color: "#FAF6F0",
    fontSize: 14,
    fontWeight: "700",
  },
  meta: {
    color: "#9A897E",
    fontSize: 12,
    marginTop: 2,
  },
  typeTag: {
    fontSize: 12,
    fontWeight: "700",
  },
  time: {
    color: "#8A796F",
    fontSize: 11,
    marginTop: 2,
  },
});
