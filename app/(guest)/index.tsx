import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import QRCode from "react-native-qrcode-svg";
import {
  triggerHapticImpact,
  triggerHapticNotification,
  triggerHapticSelection,
} from "@/lib/haptics";
import { Gift, Maximize2, Snowflake, WifiOff } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useResponsive } from "@/hooks/useResponsive";
import { PALETTE } from "@/constants/theme";
import { fetchMyCard } from "@/lib/api";
import { loadOfflineGuestCard, saveOfflineGuestCard } from "@/lib/offlineQr";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggleButton } from "@/components/ThemeToggleButton";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import {
  FestiveConfetti,
  NewYearCountdownPill,
  NewYearGarland,
  SubtleSnowfall,
} from "@/components/NewYearDecor";
import { QRModal } from "@/components/QRModal";
import type { LoyaltyCard as LoyaltyCardModel } from "@/types/database";

export default function GuestCardScreen() {
  const { profile } = useAuth();
  const { colors, isDark, newYearMode, toggleNewYearMode } = useTheme();
  const { t } = useLanguage();
  const { isWide, paddingX } = useResponsive();

  const [card, setCard] = useState<LoyaltyCardModel | null>(null);
  const [offlineCode, setOfflineCode] = useState<string>("QC-0000");
  const [isOffline, setIsOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [qrModalMode, setQrModalMode] = useState<"enlarge" | "redeem" | null>(
    null
  );
  const [showConfetti, setShowConfetti] = useState(false);
  const prevFreeCupsRef = useRef<number | null>(null);

  const loadCard = useCallback(async () => {
    try {
      const remote = await fetchMyCard();
      if (remote) {
        if (
          prevFreeCupsRef.current !== null &&
          remote.free_cups > prevFreeCupsRef.current
        ) {
          setShowConfetti(true);
          triggerHapticNotification("success");
          setTimeout(() => setShowConfetti(false), 2600);
        }
        prevFreeCupsRef.current = remote.free_cups;
        setCard(remote);
        setOfflineCode(remote.card_code);
        setIsOffline(false);

        await saveOfflineGuestCard({
          cardCode: remote.card_code,
          guestName: profile?.full_name ?? t("common.guest"),
          stamps: remote.stamps,
          freeCups: remote.free_cups,
          cachedAt: new Date().toISOString(),
        });
      }
    } catch {
      const cached = await loadOfflineGuestCard();
      if (cached) {
        setOfflineCode(cached.cardCode);
        setCard((prev) =>
          prev ?? {
            id: "offline",
            user_id: profile?.id ?? "",
            card_code: cached.cardCode,
            stamps: cached.stamps,
            free_cups: cached.freeCups,
            total_stamps_earned: cached.stamps,
            total_free_redeemed: 0,
            created_at: cached.cachedAt,
            updated_at: cached.cachedAt,
          }
        );
        setIsOffline(true);
      }
    }
  }, [profile?.full_name, profile?.id, t]);

  useEffect(() => {
    loadOfflineGuestCard().then((cached) => {
      if (cached) {
        setOfflineCode(cached.cardCode);
      }
    });
    loadCard();
  }, [loadCard]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCard();
    setRefreshing(false);
  };

  const handleSnowflakePress = () => {
    triggerHapticSelection();
    toggleNewYearMode();
  };

  const firstName =
    (profile?.full_name ?? "").trim().split(/\s+/)[0] || t("common.guest");
  const cardCode = card?.card_code ?? offlineCode;
  const stamps = card?.stamps ?? 0;
  const freeCups = card?.free_cups ?? 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      {newYearMode && <SubtleSnowfall />}
      <FestiveConfetti visible={showConfetti} />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingHorizontal: paddingX,
            maxWidth: isWide ? 920 : 480,
          },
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
        {newYearMode && <NewYearGarland />}

        {/* Top header with theme toggle, countdown pill & snowflake toggle */}
        <View style={styles.topBar}>
          <View style={styles.topBarSide}>
            <ThemeToggleButton />
          </View>
          <View style={styles.topBarCenter}>
            {newYearMode ? <NewYearCountdownPill isDark={isDark} /> : null}
          </View>
          <View style={[styles.topBarSide, { alignItems: "flex-end" }]}>
            <Pressable
              onPress={handleSnowflakePress}
              hitSlop={10}
              style={[
                styles.snowflakeBtn,
                {
                  backgroundColor: newYearMode ? colors.card : "transparent",
                  borderColor: newYearMode ? colors.border : "transparent",
                },
              ]}
              accessibilityLabel={t("guest.nyToggleA11y")}
            >
              <Snowflake
                size={18}
                color={newYearMode ? colors.accent : colors.textMuted}
              />
            </Pressable>
          </View>
        </View>

        {/* Brand logo & greeting */}
        <View style={styles.brandHeader}>
          <BrandLogo size={isWide ? 72 : 64} rounded />
          <Text style={[styles.brandLabel, { color: colors.textSecondary }]}>
            QAZBEK&apos;S COFFEE
          </Text>
          <Text
            style={[
              styles.greeting,
              isWide && { fontSize: 26 },
              { color: colors.text },
            ]}
          >
            {t("guest.greeting", { name: firstName })}
          </Text>
        </View>

        {isOffline ? (
          <View style={styles.offlineBanner}>
            <WifiOff size={14} color={PALETTE.caramel} />
            <Text style={styles.offlineText}>{t("guest.offlineBanner")}</Text>
          </View>
        ) : null}

        {/* Responsive 1-col (phone) / 2-col (tablet & desktop) content grid */}
        <View style={[styles.cardsLayout, isWide && styles.cardsLayoutWide]}>
          <View style={isWide ? styles.leftCol : undefined}>
            {/* Unlocked 6th free cup evergreen banner */}
            {freeCups > 0 ? (
              <View style={styles.freeBanner}>
                <View style={styles.freeBannerLeft}>
                  <View style={styles.freeIconCircle}>
                    <Gift size={20} color="#FAF6F0" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.freeTitle}>{t("guest.freeTitle")}</Text>
                    <Text style={styles.freeSub}>
                      {t("guest.freeSub", { count: freeCups })}
                    </Text>
                  </View>
                </View>
                <Pressable
                  style={styles.redeemBtn}
                  onPress={() => {
                    triggerHapticImpact("medium");
                    setQrModalMode("redeem");
                  }}
                >
                  <Text style={styles.redeemBtnText}>
                    {t("guest.redeemBtn")}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {/* Dark Espresso 5+1 Card */}
            <LoyaltyCard
              stamps={stamps}
              freeCups={freeCups}
              newYearMode={newYearMode}
            />
          </View>

          {/* Permanent QR Code Card */}
          <Pressable
            onPress={() => setQrModalMode("enlarge")}
            style={[
              styles.qrCard,
              isWide && styles.qrCardWide,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.qrHeaderRow}>
              <Text style={[styles.qrTitle, { color: colors.text }]}>
                {t("guest.qrTitle")}
              </Text>
              <Maximize2 size={16} color={colors.textMuted} />
            </View>

            <View style={styles.qrBox}>
              <QRCode
                value={cardCode}
                size={isWide ? 186 : 168}
                color={PALETTE.espresso}
                backgroundColor="#FFFFFF"
              />
            </View>

            <Text style={[styles.cardCodeText, { color: colors.text }]}>
              {cardCode}
            </Text>
            <Text style={[styles.qrHint, { color: colors.textMuted }]}>
              {t("guest.qrHint")}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <QRModal
        visible={qrModalMode !== null}
        mode={qrModalMode ?? "enlarge"}
        cardCode={cardCode}
        onClose={() => setQrModalMode(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    paddingBottom: 32,
    width: "100%",
    alignSelf: "center",
  },
  cardsLayout: {
    width: "100%",
  },
  cardsLayoutWide: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 24,
    marginTop: 8,
  },
  leftCol: {
    flex: 1.15,
  },
  qrCardWide: {
    flex: 0.85,
    marginTop: 0,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
    minHeight: 38,
  },
  topBarSide: {
    width: 40,
  },
  topBarCenter: {
    flex: 1,
    alignItems: "center",
  },
  snowflakeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  brandHeader: {
    alignItems: "center",
    marginTop: 8,
    marginBottom: 18,
  },
  brandLabel: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 2,
  },
  greeting: {
    marginTop: 4,
    fontSize: 22,
    fontWeight: "700",
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "rgba(200, 125, 75, 0.14)",
  },
  offlineText: {
    fontSize: 12,
    color: PALETTE.caramel,
    fontWeight: "600",
  },
  freeBanner: {
    backgroundColor: PALETTE.evergreen,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  freeBannerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  freeIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  freeTitle: {
    color: "#FAF6F0",
    fontSize: 14,
    fontWeight: "700",
  },
  freeSub: {
    color: "#D3EBDD",
    fontSize: 12,
    marginTop: 2,
  },
  redeemBtn: {
    backgroundColor: "#FAF6F0",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  redeemBtnText: {
    color: PALETTE.evergreen,
    fontSize: 13,
    fontWeight: "700",
  },
  qrCard: {
    marginTop: 18,
    borderRadius: 24,
    borderWidth: 1,
    paddingVertical: 20,
    paddingHorizontal: 20,
    alignItems: "center",
    shadowColor: "#1E1613",
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  qrHeaderRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 14,
  },
  qrTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  qrBox: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
  },
  cardCodeText: {
    marginTop: 14,
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  qrHint: {
    marginTop: 4,
    fontSize: 12,
  },
});
