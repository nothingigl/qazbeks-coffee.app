import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  CheckCircle2,
  Gift,
  QrCode,
  RotateCcw,
  Sparkles,
} from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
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

  // 3-minute undo countdown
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
    // Clear selected drink if not in current mode list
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
      // Auto-switch to redeem mode if QR was a 2-min free cup code
      if (raw.toUpperCase().includes("REDEEM") && found.free_cups > 0) {
        setMode("redeem");
      } else {
        setMode("stamp");
      }
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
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

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
      }
      setSelectedDrinkId(null);
    } catch (e: any) {
      setFeedback({
        type: "error",
        text: e?.message ?? "Не удалось провести операцию",
      });
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
          () => {}
        );
      }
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
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Касса QAZBEK&apos;S</Text>
          <Pressable
            style={styles.scanHeaderBtn}
            onPress={() => setScannerOpen(true)}
          >
            <QrCode size={18} color="#FAF6F0" />
            <Text style={styles.scanHeaderText}>Сканер</Text>
          </Pressable>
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
                  active && styles.baristaPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.baristaPillText,
                    active && styles.baristaPillTextActive,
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
          {/* Guest privacy-safe card (ONLY name, card code, stamps & free cups) */}
          {guest ? (
            <Pressable
              style={styles.guestCard}
              onPress={() => setScannerOpen(true)}
            >
              <View>
                <Text style={styles.guestLabel}>Гость · {guest.card_code}</Text>
                <Text style={styles.guestName}>{guest.guest_name}</Text>
                <Text style={styles.guestLimit}>
                  Сегодня: {guest.stamps_today}/3 шт.
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.guestLabel}>Штампы</Text>
                <Text style={styles.guestStamps}>{guest.stamps} / 5</Text>
                {guest.free_cups > 0 ? (
                  <View style={styles.freePill}>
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
              style={styles.emptyGuestCard}
              onPress={() => setScannerOpen(true)}
            >
              <QrCode size={28} color={PALETTE.caramelLight} />
              <Text style={styles.emptyGuestTitle}>
                Отсканируйте QR-код гостя
              </Text>
              <Text style={styles.emptyGuestSub}>
                Отображается только имя гостя и баланс карты 5+1
              </Text>
            </Pressable>
          )}

          {/* Mode switcher: +1 Штамп (12) vs 🎁 Выдать 6-ю (7) */}
          <View style={styles.modeRow}>
            <Pressable
              style={[
                styles.modeBtn,
                mode === "stamp" && styles.modeBtnStampActive,
              ]}
              onPress={() => setMode("stamp")}
            >
              <Text
                style={[
                  styles.modeBtnText,
                  mode === "stamp" && styles.modeBtnTextActive,
                ]}
              >
                +1 Штамп (12)
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.modeBtn,
                mode === "redeem" && styles.modeBtnRedeemActive,
              ]}
              onPress={() => setMode("redeem")}
            >
              <Text
                style={[
                  styles.modeBtnText,
                  mode === "redeem" && styles.modeBtnTextActive,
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
                feedback.type === "success"
                  ? styles.feedbackSuccess
                  : styles.feedbackError,
              ]}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 size={16} color="#B8EBD0" />
              ) : (
                <Sparkles size={16} color="#F7B3B3" />
              )}
              <Text style={styles.feedbackText}>{feedback.text}</Text>
            </View>
          ) : null}

          {/* 3-minute Undo button */}
          {lastAction && undoSecondsLeft > 0 ? (
            <Pressable
              style={styles.undoBtn}
              onPress={handleUndo}
              disabled={busy}
            >
              <RotateCcw size={15} color={PALETTE.caramelLight} />
              <Text style={styles.undoText} numberOfLines={1}>
                Отменить последний скан ({formatUndoTimer(undoSecondsLeft)})
              </Text>
            </Pressable>
          ) : null}

          {/* 2-column drink grid matching the mockup */}
          <View style={styles.grid}>
            {visibleDrinks.map((drink) => {
              const selected = selectedDrinkId === drink.id;
              return (
                <Pressable
                  key={drink.id}
                  onPress={() => setSelectedDrinkId(drink.id)}
                  style={[
                    styles.drinkTile,
                    selected &&
                      (mode === "stamp"
                        ? styles.drinkTileSelectedStamp
                        : styles.drinkTileSelectedRedeem),
                  ]}
                >
                  <Text style={styles.drinkTileName} numberOfLines={2}>
                    {drink.name}
                  </Text>
                  <Text style={styles.drinkTilePrice}>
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
            mode === "redeem" ? styles.ctaBtnRedeem : styles.ctaBtnStamp,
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
    backgroundColor: PALETTE.espresso,
  },
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 14,
    maxWidth: 500,
    width: "100%",
    alignSelf: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerTitle: {
    color: "#FAF6F0",
    fontSize: 20,
    fontWeight: "700",
  },
  scanHeaderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: PALETTE.espressoSecondary,
    borderWidth: 1,
    borderColor: "#46372F",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  scanHeaderText: {
    color: "#FAF6F0",
    fontSize: 13,
    fontWeight: "600",
  },
  baristaRow: {
    gap: 10,
    paddingVertical: 2,
  },
  baristaPill: {
    backgroundColor: PALETTE.espressoSecondary,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#3D2F28",
  },
  baristaPillActive: {
    backgroundColor: "#FAF6F0",
    borderColor: "#FAF6F0",
  },
  baristaPillText: {
    color: "#B9A99F",
    fontSize: 14,
    fontWeight: "600",
  },
  baristaPillTextActive: {
    color: PALETTE.espresso,
    fontWeight: "700",
  },
  guestCard: {
    backgroundColor: PALETTE.espressoSecondary,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#3D2F28",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  guestLabel: {
    color: "#9A897E",
    fontSize: 12,
  },
  guestName: {
    color: "#FAF6F0",
    fontSize: 19,
    fontWeight: "700",
    marginTop: 2,
  },
  guestLimit: {
    color: "#A8968B",
    fontSize: 11,
    marginTop: 4,
  },
  guestStamps: {
    color: "#FAF6F0",
    fontSize: 19,
    fontWeight: "700",
    marginTop: 2,
  },
  freePill: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: PALETTE.evergreen,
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
    backgroundColor: PALETTE.espressoSecondary,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#57463D",
    alignItems: "center",
    marginBottom: 14,
    gap: 6,
  },
  emptyGuestTitle: {
    color: "#FAF6F0",
    fontSize: 15,
    fontWeight: "700",
  },
  emptyGuestSub: {
    color: "#9A897E",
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
    backgroundColor: PALETTE.espressoSecondary,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3D2F28",
  },
  modeBtnStampActive: {
    backgroundColor: "rgba(200, 125, 75, 0.22)",
    borderColor: PALETTE.caramel,
  },
  modeBtnRedeemActive: {
    backgroundColor: "rgba(45, 106, 79, 0.28)",
    borderColor: PALETTE.evergreen,
  },
  modeBtnText: {
    color: "#A9988E",
    fontSize: 13,
    fontWeight: "700",
  },
  modeBtnTextActive: {
    color: "#FAF6F0",
  },
  feedbackBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 14,
    marginBottom: 12,
  },
  feedbackSuccess: {
    backgroundColor: "rgba(45, 106, 79, 0.3)",
  },
  feedbackError: {
    backgroundColor: "rgba(184, 59, 59, 0.3)",
  },
  feedbackText: {
    flex: 1,
    color: "#FAF6F0",
    fontSize: 13,
    lineHeight: 18,
  },
  undoBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#57463D",
    backgroundColor: PALETTE.espressoSecondary,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  undoText: {
    color: PALETTE.caramelLight,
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
    backgroundColor: PALETTE.espressoSecondary,
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: "#382A24",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 82,
  },
  drinkTileSelectedStamp: {
    borderColor: PALETTE.caramelLight,
    backgroundColor: "#382820",
  },
  drinkTileSelectedRedeem: {
    borderColor: "#4EA07A",
    backgroundColor: "#1E362B",
  },
  drinkTileName: {
    color: "#FAF6F0",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },
  drinkTilePrice: {
    color: "#B4A296",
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
  ctaBtnStamp: {
    backgroundColor: PALETTE.caramel,
  },
  ctaBtnRedeem: {
    backgroundColor: PALETTE.evergreen,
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
