import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { Check } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { PALETTE } from "@/constants/theme";
import { fetchDrinks, updateDrink } from "@/lib/api";
import { BrandLogo } from "@/components/BrandLogo";
import { useResponsive } from "@/hooks/useResponsive";
import type { Drink } from "@/types/database";

/**
 * Owner Menu 5+1 manager:
 * Edit price in KZT and independently toggle can_earn_stamp & can_redeem_free.
 */
export default function OwnerMenuScreen() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { isWide, contentMaxWidth, paddingX } = useResponsive();
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchDrinks();
      setDrinks(data);
      const drafts: Record<string, string> = {};
      for (const d of data) drafts[d.id] = String(d.price_kzt);
      setPriceDrafts(drafts);
    } catch (e: any) {
      setError(e?.message ?? t("ownerMenu.errLoad"));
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

  const handleToggle = async (
    drink: Drink,
    field: "can_earn_stamp" | "can_redeem_free",
    value: boolean
  ) => {
    setError(null);
    setSavingId(drink.id);
    try {
      const updated = await updateDrink(drink.id, { [field]: value });
      setDrinks((prev) => prev.map((d) => (d.id === drink.id ? updated : d)));
    } catch (e: any) {
      setError(e?.message ?? t("ownerMenu.errUpdate"));
    } finally {
      setSavingId(null);
    }
  };

  const handleSavePrice = async (drink: Drink) => {
    const raw = (priceDrafts[drink.id] ?? "").replace(/\D/g, "");
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed) || parsed < 0) return;
    if (parsed === drink.price_kzt) return;

    setError(null);
    setSavingId(drink.id);
    try {
      const updated = await updateDrink(drink.id, { price_kzt: parsed });
      setDrinks((prev) => prev.map((d) => (d.id === drink.id ? updated : d)));
    } catch (e: any) {
      setError(e?.message ?? t("ownerMenu.errPrice"));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.header,
          { maxWidth: contentMaxWidth, paddingHorizontal: paddingX },
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <BrandLogo size={36} rounded />
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("ownerMenu.title")}
            </Text>
            <Text style={[styles.sub, { color: colors.textMuted }]}>
              {t("ownerMenu.sub")}
            </Text>
          </View>
        </View>
      </View>

      {error ? (
        <View
          style={[
            styles.errorBox,
            {
              maxWidth: contentMaxWidth - paddingX * 2,
              width: "100%",
              alignSelf: "center",
            },
          ]}
        >
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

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
          <View
            style={
              isWide
                ? {
                    flexDirection: "row",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    gap: 14,
                  }
                : { gap: 12 }
            }
          >
            {drinks.map((drink) => {
              const draft = priceDrafts[drink.id] ?? String(drink.price_kzt);
              const priceChanged = draft !== String(drink.price_kzt);
              const isSaving = savingId === drink.id;

              return (
                <View
                  key={drink.id}
                  style={[
                    styles.card,
                    isWide && { width: "48.8%" },
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.topRow}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={[styles.drinkName, { color: colors.text }]}>
                        {drink.name}
                      </Text>
                      <Text style={[styles.cat, { color: colors.textMuted }]}>
                        {drink.category}
                      </Text>
                    </View>

                    <View style={styles.priceWrap}>
                      <TextInput
                        style={[
                          styles.priceInput,
                          {
                            backgroundColor: colors.bg,
                            borderColor: colors.border,
                            color: colors.text,
                          },
                        ]}
                        value={draft}
                        onChangeText={(txt) =>
                          setPriceDrafts((prev) => ({
                            ...prev,
                            [drink.id]: txt.replace(/[^0-9]/g, ""),
                          }))
                        }
                        keyboardType="number-pad"
                        maxLength={6}
                      />
                      <Text
                        style={[styles.currency, { color: colors.textMuted }]}
                      >
                        ₸
                      </Text>
                      {priceChanged ? (
                        <Pressable
                          style={styles.savePriceBtn}
                          onPress={() => handleSavePrice(drink)}
                          disabled={isSaving}
                        >
                          <Check size={15} color="#FAF6F0" />
                        </Pressable>
                      ) : null}
                    </View>
                  </View>

                  <View
                    style={[styles.divider, { backgroundColor: colors.border }]}
                  />

                  <View style={styles.togglesRow}>
                    <View style={styles.toggleItem}>
                      <Text
                        style={[
                          styles.toggleLabel,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {t("ownerMenu.stampLabel")}
                      </Text>
                      <Switch
                        value={drink.can_earn_stamp}
                        disabled={isSaving}
                        onValueChange={(v) =>
                          handleToggle(drink, "can_earn_stamp", v)
                        }
                        trackColor={{
                          false: "#D8CBC0",
                          true: PALETTE.caramel,
                        }}
                        thumbColor="#FFFFFF"
                      />
                    </View>

                    <View style={styles.toggleItem}>
                      <Text
                        style={[
                          styles.toggleLabel,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {t("ownerMenu.freeLabel")}
                      </Text>
                      <Switch
                        value={drink.can_redeem_free}
                        disabled={isSaving}
                        onValueChange={(v) =>
                          handleToggle(drink, "can_redeem_free", v)
                        }
                        trackColor={{
                          false: "#D8CBC0",
                          true: PALETTE.evergreen,
                        }}
                        thumbColor="#FFFFFF"
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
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
    marginTop: 3,
  },
  errorBox: {
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: PALETTE.dangerSoft,
  },
  errorText: {
    color: PALETTE.danger,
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
    gap: 12,
    maxWidth: 520,
    width: "100%",
    alignSelf: "center",
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  drinkName: {
    fontSize: 15,
    fontWeight: "700",
  },
  cat: {
    fontSize: 12,
    marginTop: 2,
  },
  priceWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  priceInput: {
    width: 74,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "right",
  },
  currency: {
    fontSize: 14,
    fontWeight: "600",
  },
  savePriceBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: PALETTE.evergreen,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  togglesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  toggleItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
});
