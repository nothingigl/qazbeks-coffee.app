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
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useDevPreview } from "@/contexts/DevPreviewContext";
import { useResponsive } from "@/hooks/useResponsive";
import { formatKzt, PALETTE } from "@/constants/theme";
import { fetchDrinks } from "@/lib/api";
import { BrandLogo } from "@/components/BrandLogo";
import type { Drink } from "@/types/database";

type MenuFilter = "eligible" | "excluded";

export default function GuestMenuScreen() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { sandboxMode } = useDevPreview();
  const { isWide, paddingX, contentMaxWidth } = useResponsive();
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [filter, setFilter] = useState<MenuFilter>("eligible");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchDrinks();
      setDrinks(data);
    } finally {
      setLoading(false);
    }
  }, [sandboxMode]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const eligibleCount = useMemo(
    () => drinks.filter((d) => d.can_earn_stamp).length,
    [drinks]
  );

  const filtered = useMemo(
    () =>
      drinks.filter((d) =>
        filter === "eligible" ? d.can_earn_stamp : !d.can_earn_stamp
      ),
    [drinks, filter]
  );

  const grouped = useMemo(() => {
    const map = new Map<string, Drink[]>();
    for (const d of filtered) {
      const arr = map.get(d.category) ?? [];
      arr.push(d);
      map.set(d.category, arr);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.header,
          { paddingHorizontal: paddingX, maxWidth: contentMaxWidth },
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <BrandLogo size={38} rounded />
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("menu.title")}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {t("menu.subtitle", { count: eligibleCount })}
            </Text>
          </View>
        </View>

        {/* Filter toggle */}
        <View
          style={[
            styles.segment,
            isWide && { maxWidth: 420 },
            { backgroundColor: colors.cardElevated, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => setFilter("eligible")}
            style={[
              styles.segmentBtn,
              filter === "eligible" && { backgroundColor: PALETTE.espresso },
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                {
                  color:
                    filter === "eligible" ? "#FAF6F0" : colors.textSecondary,
                },
              ]}
            >
              {t("menu.filterEligible", { count: eligibleCount })}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setFilter("excluded")}
            style={[
              styles.segmentBtn,
              filter === "excluded" && { backgroundColor: PALETTE.espresso },
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                {
                  color:
                    filter === "excluded" ? "#FAF6F0" : colors.textSecondary,
                },
              ]}
            >
              {t("menu.filterExcluded")}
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
            { paddingHorizontal: paddingX, maxWidth: contentMaxWidth },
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
          {grouped.map(([category, items]) => (
            <View key={category} style={styles.section}>
              <Text style={[styles.catTitle, { color: colors.textMuted }]}>
                {category}
              </Text>
              {isWide ? (
                <View style={styles.wideGrid}>
                  {items.map((drink) => (
                    <View
                      key={drink.id}
                      style={[
                        styles.wideItemCard,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={{ flex: 1, paddingRight: 10 }}>
                        <Text
                          style={[styles.drinkName, { color: colors.text }]}
                        >
                          {drink.name}
                        </Text>
                        <View style={styles.badgesRow}>
                          {drink.can_earn_stamp ? (
                            <View style={styles.stampBadge}>
                              <Text style={styles.stampBadgeText}>
                                {t("loyalty.stampPlus")}
                              </Text>
                            </View>
                          ) : (
                            <Text
                              style={[
                                styles.noStamp,
                                { color: colors.textMuted },
                              ]}
                            >
                              {t("menu.notEligible")}
                            </Text>
                          )}
                          {drink.can_redeem_free ? (
                            <View style={styles.freeBadge}>
                              <Text style={styles.freeBadgeText}>
                                {t("loyalty.sixthFree")}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                      <Text style={[styles.price, { color: colors.text }]}>
                        {formatKzt(drink.price_kzt)}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <View
                  style={[
                    styles.listCard,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  {items.map((drink, idx) => (
                    <View
                      key={drink.id}
                      style={[
                        styles.row,
                        idx > 0 && {
                          borderTopWidth: 1,
                          borderTopColor: colors.border,
                        },
                      ]}
                    >
                      <View style={{ flex: 1, paddingRight: 10 }}>
                        <Text
                          style={[styles.drinkName, { color: colors.text }]}
                        >
                          {drink.name}
                        </Text>
                        <View style={styles.badgesRow}>
                          {drink.can_earn_stamp ? (
                            <View style={styles.stampBadge}>
                              <Text style={styles.stampBadgeText}>
                                {t("loyalty.stampPlus")}
                              </Text>
                            </View>
                          ) : (
                            <Text
                              style={[
                                styles.noStamp,
                                { color: colors.textMuted },
                              ]}
                            >
                              {t("menu.notEligible")}
                            </Text>
                          )}
                          {drink.can_redeem_free ? (
                            <View style={styles.freeBadge}>
                              <Text style={styles.freeBadgeText}>
                                {t("loyalty.sixthFree")}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                      <Text style={[styles.price, { color: colors.text }]}>
                        {formatKzt(drink.price_kzt)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))}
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
    paddingTop: 12,
    paddingBottom: 12,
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
  segment: {
    marginTop: 14,
    flexDirection: "row",
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "700",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingBottom: 28,
    width: "100%",
    alignSelf: "center",
  },
  wideGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  wideItemCard: {
    width: "48.8%",
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  section: {
    marginBottom: 18,
  },
  catTitle: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 8,
    marginLeft: 4,
  },
  listCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  drinkName: {
    fontSize: 15,
    fontWeight: "600",
  },
  badgesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
  },
  stampBadge: {
    backgroundColor: "rgba(200, 125, 75, 0.16)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  stampBadgeText: {
    color: PALETTE.caramel,
    fontSize: 11,
    fontWeight: "700",
  },
  freeBadge: {
    backgroundColor: "rgba(45, 106, 79, 0.16)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  freeBadgeText: {
    color: PALETTE.evergreen,
    fontSize: 11,
    fontWeight: "700",
  },
  noStamp: {
    fontSize: 11,
  },
  price: {
    fontSize: 15,
    fontWeight: "700",
  },
});
