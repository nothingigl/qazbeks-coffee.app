import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  triggerHapticImpact,
  triggerHapticNotification,
} from "@/lib/haptics";
import {
  CheckCircle2,
  Gift,
  QrCode,
  RotateCcw,
  Sparkles,
} from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { formatKzt, PALETTE } from "@/constants/theme";
import {
  awardStamp,
  fetchBaristaProfiles,
  fetchDrinks,
  lookupGuestByCard,
  redeemFreeCup,
  undoLastTransaction,
} from "@/lib/api";
import { CameraScannerModal } from "@/components/CameraScannerModal";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggleButton } from "@/components/ThemeToggleButton";
import type {
  BaristaGuestLookup,
  BaristaProfile,
  Drink,
} from "@/types/database";

type RegisterMode = "stamp" | "redeem";

interface LastActionState {
  transactionId: string;
  label: string;
  expiresAt: number;
}

export default function BaristaScannerScreen() {
  const { profile } = useAuth();
  const { colors, isDark } = useTheme();
  const [baristas, setBaristas] = useState<BaristaProfile[]>([]);
  const [activeBarista, setActiveBarista] = useState<string>("");
  const [drinks, setDrinks] = useState<Drink[]>([]);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [guest, setGuest] = useState<BaristaGuestLookup | null>(null);
  const [mode, setMode] = useState<RegisterMode>("stamp");
  const [selectedDrinkId, setSelectedDrinkId] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [lastAction, setLastAction] = useState<LastActionState | null>(null);
  const [undoSecondsLeft, setUndoSecondsLeft] = useState(0);

  const loadInitial = useCallback(async () => {
    try {
      const [profilesData, drinksData] = await Promise.all([
        fetchBaristaProfiles(),
        fetchDrinks(),
      ]);
      setBaristas(profilesData);
      setDrinks(drinksData);

      if (!activeBarista) {
        const ownFirst = profile?.full_name?.trim().split(/\s+/)[0];
        const matchOwn = profilesData.find(
          (b) => b.display_name.toLowerCase() === ownFirst?.toLowerCase()
        );
        setActiveBarista(
          matchOwn?.display_name ??
            profilesData[0]?.display_name ??
            ownFirst ??
            "Бариста"
        );
      }
    } catch (e: any) {
      setFeedback({
        type: "error",
        text: e?.message ?? "Не удалось загрузить меню кассы",
      });
    }
  }, [activeBarista, profile?.full_name]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (!lastAction) {
      setUndoSecondsLeft(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(
        0,
        Math.ceil((lastAction.expiresAt - Date.now()) / 1000)
      );
      setUndoSecondsLeft(diff);
      if (diff <= 0) {
        setLastAction(null);
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [lastAction]);

  const visibleDrinks = useMemo(() => {
    if (mode === "stamp") {
      return drinks.filter((d) => d.can_earn_stamp);
    }
    return drinks.filter((d) => d.can_redeem_free);
  }, [drinks, mode]);

  useEffect(() => {
    if (
      selectedDrinkId &&
      !visibleDrinks.some((d) => d.id === selectedDrinkId)
    ) {
      setSelectedDrinkId(null);
    }
  }, [selectedDrinkId, visibleDrinks]);

  const handleScannedPayload = async (raw: string) => {
    setScannerOpen(false);
    setFeedback(null);
    setBusy(true);
    try {
      const found = await lookupGuestByCard(raw);
      if (!found) {
        setFeedback({ type: "error", text: `Карта "${raw}" не найдена` });
        return;
      }
      setGuest(found);
      if (raw.toUpperCase().includes("REDEEM") && found.free_cups > 0) {
        setMode("redeem");
      } else {
        setMode("stamp");
      }
      triggerHapticImpact("light");
    } catch (e: any) {
      setFeedback({
        type: "error",
        text: e?.message ?? "Ошибка поиска карты гостя",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!guest || !selectedDrinkId || !activeBarista) return;
    setBusy(true);
    setFeedback(null);

    try {
      if (mode === "stamp") {
        const res = await awardStamp(
          guest.card_code,
          selectedDrinkId,
          activeBarista
        );
        setGuest({
          ...guest,
          stamps: res.stamps,
          free_cups: res.free_cups,
          stamps_today: res.stamps_today,
        });
        setLastAction({
          transactionId: res.transaction_id,
          label: `+1 штамп (${res.drink_name}) · ${res.guest_name}`,
          expiresAt: Date.now() + 3 * 60 * 1000,
        });
        setFeedback({
          type: "success",
          text: res.triggered_free_cup
            ? `🎉 5-й штамп! У ${res.guest_name} открылась 6-я бесплатная чашка!`
            : `Начислен +1 штамп (${res.drink_name}). Баланс: ${res.stamps}/5`,
        });
      } else {
        const res = await redeemFreeCup(
          guest.card_code,
          selectedDrinkId,
          activeBarista
        );
        setGuest({
          ...guest,
          stamps: res.stamps,
          free_cups: res.free_cups,
        });
        setLastAction({
          transactionId: res.transaction_id,
          label: `🎁 6-я бесплатно (${res.drink_name}) · ${res.guest_name}`,
          expiresAt: Date.now() + 3 * 60 * 1000,
        });
        setFeedback({
          type: "success",
          text: `Выдана 6-я бесплатная чашка: ${res.drink_name}`,
        });
      }

      triggerHapticNotification("success");
      setSelectedDrinkId(null);
    } catch (e: any) {
      setFeedback({
        type: "error",
        text: e?.message ?? "Не удалось провести операцию",
      });
      triggerHapticNotification("error");
    } finally {
      setBusy(false);
    }
  };

  const handleUndo = async () => {
    if (!lastAction) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await undoLastTransaction(lastAction.transactionId);
      if (guest && guest.card_code === res.card_code) {
        setGuest({
          ...guest,
          stamps: res.stamps,
          free_cups: res.free_cups,
        });
      }
      setLastAction(null);
      setFeedback({
        type: "success",
        text: "Последний скан отменён. Баланс гостя восстановлен.",
      });
    } catch (e: any) {
      setFeedback({
        type: "error",
        text: e?.message ?? "Не удалось отменить операцию",
      });
    } finally {
      setBusy(false);
    }
  };

  const formatUndoTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const canSubmit =
    Boolean(guest) &&
    Boolean(selectedDrinkId) &&
    Boolean(activeBarista) &&
    !busy &&
    (mode === "stamp" || (guest?.free_cups ?? 0) > 0);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View style={styles.container}>
        {/* Header with BrandLogo, ThemeToggleButton, and Scan button */}
        <View style={styles.header}>
          <View style={styles.headerBrand}>
            <BrandLogo size={32} rounded />
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              Касса QAZBEK&apos;S
            </Text>
          </View>
          <View style={styles.headerRight}>
            <ThemeToggleButton size={36} />
            <Pressable
              style={[
                styles.scanHeaderBtn,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => setScannerOpen(true)}
            >
              <QrCode size={17} color={colors.text} />
              <Text style={[styles.scanHeaderText, { color: colors.text }]}>
                Сканер
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Active shift barista switcher */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.baristaRow}
          style={{ flexGrow: 0, marginBottom: 14 }}
        >
          {baristas.map((b) => {
            const active = activeBarista === b.display_name;
            return (
              <Pressable
                key={b.id}
                onPress={() => setActiveBarista(b.display_name)}
                style={[
                  styles.baristaPill,
                  {
                    backgroundColor: active
                      ? isDark
                        ? "#FAF6F0"
                        : PALETTE.espresso
                      : colors.card,
                    borderColor: active
                      ? isDark
                        ? "#FAF6F0"
                        : PALETTE.espresso
                      : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.baristaPillText,
                    {
                      color: active
                        ? isDark
                          ? PALETTE.espresso
                          : "#FAF6F0"
                        : colors.textSecondary,
                      fontWeight: active ? "700" : "600",
                    },
                  ]}
                >
                  {b.display_name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          {/* Guest privacy-safe card */}
          {guest ? (
            <Pressable
              style={[
                styles.guestCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
              onPress={() => setScannerOpen(true)}
            >
              <View>
                <Text style={[styles.guestLabel, { color: colors.textMuted }]}>
                  Гость · {guest.card_code}
                </Text>
                <Text style={[styles.guestName, { color: colors.text }]}>
                  {guest.guest_name}
                </Text>
                <Text style={[styles.guestLimit, { color: colors.textMuted }]}>
                  Сегодня: {guest.stamps_today}/3 шт.
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={[styles.guestLabel, { color: colors.textMuted }]}>
                  Штампы
                </Text>
                <Text style={[styles.guestStamps, { color: colors.text }]}>
                  {guest.stamps} / 5
                </Text>
                {guest.free_cups > 0 ? (
                  <View
                    style={[
                      styles.freePill,
                      { backgroundColor: colors.evergreen },
                    ]}
                  >
                    <Gift size={12} color="#FAF6F0" />
                    <Text style={styles.freePillText}>
                      6-я: {guest.free_cups} шт.
                    </Text>
                  </View>
                ) : null}
              </View>
            </Pressable>
          ) : (
            <Pressable
              style={[
                styles.emptyGuestCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
              onPress={() => setScannerOpen(true)}
            >
              <QrCode size={28} color={colors.accent} />
              <Text style={[styles.emptyGuestTitle, { color: colors.text }]}>
                Отсканируйте QR-код гостя
              </Text>
              <Text style={[styles.emptyGuestSub, { color: colors.textMuted }]}>
                Отображается только имя гостя и баланс карты 5+1
              </Text>
            </Pressable>
          )}

          {/* Mode switcher: +1 Штамп (12) vs 🎁 Выдать 6-ю (7) */}
          <View style={styles.modeRow}>
            <Pressable
              style={[
                styles.modeBtn,
                {
                  backgroundColor:
                    mode === "stamp"
                      ? isDark
                        ? "rgba(224, 154, 100, 0.2)"
                        : "rgba(200, 125, 75, 0.14)"
                      : colors.card,
                  borderColor:
                    mode === "stamp" ? colors.accent : colors.border,
                },
              ]}
              onPress={() => setMode("stamp")}
            >
              <Text
                style={[
                  styles.modeBtnText,
                  {
                    color:
                      mode === "stamp" ? colors.text : colors.textSecondary,
                  },
                ]}
              >
                +1 Штамп (12)
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.modeBtn,
                {
                  backgroundColor:
                    mode === "redeem"
                      ? colors.evergreenSoft
                      : colors.card,
                  borderColor:
                    mode === "redeem" ? colors.evergreen : colors.border,
                },
              ]}
              onPress={() => setMode("redeem")}
            >
              <Text
                style={[
                  styles.modeBtnText,
                  {
                    color:
                      mode === "redeem"
                        ? colors.evergreen
                        : colors.textSecondary,
                  },
                ]}
              >
                🎁 Выдать 6-ю (7)
              </Text>
            </Pressable>
          </View>

          {/* Feedback banner */}
          {feedback ? (
            <View
              style={[
                styles.feedbackBanner,
                {
                  backgroundColor:
                    feedback.type === "success"
                      ? colors.evergreenSoft
                      : colors.dangerSoft,
                },
              ]}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 size={16} color={colors.evergreen} />
              ) : (
                <Sparkles size={16} color={colors.danger} />
              )}
              <Text
                style={[
                  styles.feedbackText,
                  {
                    color:
                      feedback.type === "success"
                        ? colors.evergreen
                        : colors.danger,
                  },
                ]}
              >
                {feedback.text}
              </Text>
            </View>
          ) : null}

          {/* 3-minute Undo button */}
          {lastAction && undoSecondsLeft > 0 ? (
            <Pressable
              style={[
                styles.undoBtn,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.accent,
                },
              ]}
              onPress={handleUndo}
              disabled={busy}
            >
              <RotateCcw size={15} color={colors.accent} />
              <Text
                style={[styles.undoText, { color: colors.accent }]}
                numberOfLines={1}
              >
                Отменить последний скан ({formatUndoTimer(undoSecondsLeft)})
              </Text>
            </Pressable>
          ) : null}

          {/* 2-column drink grid */}
          <View style={styles.grid}>
            {visibleDrinks.map((drink) => {
              const selected = selectedDrinkId === drink.id;
              return (
                <Pressable
                  key={drink.id}
                  onPress={() => setSelectedDrinkId(drink.id)}
                  style={[
                    styles.drinkTile,
                    {
                      backgroundColor: selected
                        ? mode === "stamp"
                          ? isDark
                            ? "#36261E"
                            : "#FBF1E8"
                          : colors.evergreenSoft
                        : colors.card,
                      borderColor: selected
                        ? mode === "stamp"
                          ? colors.accent
                          : colors.evergreen
                        : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[styles.drinkTileName, { color: colors.text }]}
                    numberOfLines={2}
                  >
                    {drink.name}
                  </Text>
                  <Text
                    style={[styles.drinkTilePrice, { color: colors.textMuted }]}
                  >
                    {mode === "redeem"
                      ? `0 ₸ (${formatKzt(drink.price_kzt)})`
                      : formatKzt(drink.price_kzt)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {/* Bottom CTA Button */}
        <Pressable
          style={[
            styles.ctaBtn,
            {
              backgroundColor:
                mode === "redeem" ? colors.evergreen : colors.accent,
            },
            !canSubmit && styles.ctaBtnDisabled,
          ]}
          disabled={!canSubmit}
          onPress={handleConfirmAction}
        >
          {busy ? (
            <ActivityIndicator color="#FAF6F0" />
          ) : (
            <Text style={styles.ctaText}>
              {mode === "stamp"
                ? "Начислить +1 штамп"
                : "🎁 Выдать 6-ю бесплатно"}
            </Text>
          )}
        </Pressable>
      </View>

      <CameraScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={handleScannedPayload}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerBrand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  scanHeaderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  scanHeaderText: {
    fontSize: 13,
    fontWeight: "600",
  },
  baristaRow: {
    gap: 10,
    paddingVertical: 2,
  },
  baristaPill: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  baristaPillText: {
    fontSize: 14,
  },
  guestCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  guestLabel: {
    fontSize: 12,
  },
  guestName: {
    fontSize: 19,
    fontWeight: "700",
    marginTop: 2,
  },
  guestLimit: {
    fontSize: 11,
    marginTop: 4,
  },
  guestStamps: {
    fontSize: 19,
    fontWeight: "700",
    marginTop: 2,
  },
  freePill: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  freePillText: {
    color: "#FAF6F0",
    fontSize: 11,
    fontWeight: "700",
  },
  emptyGuestCard: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    marginBottom: 14,
    gap: 6,
  },
  emptyGuestTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  emptyGuestSub: {
    fontSize: 12,
    textAlign: "center",
  },
  modeRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  modeBtn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: "center",
    borderWidth: 1,
  },
  modeBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },
  feedbackBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 14,
    marginBottom: 12,
  },
  feedbackText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
  undoBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  undoText: {
    fontSize: 13,
    fontWeight: "700",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
  },
  drinkTile: {
    width: "48.3%",
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 82,
  },
  drinkTileName: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },
  drinkTilePrice: {
    fontSize: 13,
    marginTop: 5,
    fontWeight: "500",
  },
  ctaBtn: {
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 10,
  },
  ctaBtnDisabled: {
    opacity: 0.45,
  },
  ctaText: {
    color: "#FAF6F0",
    fontSize: 16,
    fontWeight: "700",
  },
});
