import React, { useEffect, useRef } from "react";
import { Animated, Platform, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { Coffee } from "lucide-react-native";
import { PALETTE } from "@/constants/theme";
import { useLanguage } from "@/contexts/LanguageContext";

interface LoyaltyCardProps {
  stamps: number;
  freeCups: number;
  newYearMode: boolean;
}

const USE_NATIVE_DRIVER = Platform.OS !== "web";

function StampCircle({
  filled,
  index,
  a11yLabel,
}: {
  filled: boolean;
  index: number;
  a11yLabel: string;
}) {
  const scale = useRef(new Animated.Value(filled ? 1 : 0.94)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: filled ? 1 : 0.95,
      friction: 7,
      tension: 120,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [filled, scale]);

  return (
    <Animated.View
      style={[
        styles.stampCircle,
        filled ? styles.stampFilled : styles.stampEmpty,
        { transform: [{ scale }] },
      ]}
      accessibilityLabel={a11yLabel}
    >
      {filled ? (
        <Coffee size={22} color="#FAF6F0" strokeWidth={2.2} />
      ) : (
        <Text style={styles.stampNumber}>{index + 1}</Text>
      )}
    </Animated.View>
  );
}

/** Pine branch with gold & crimson ornaments for New Year mode */
function PineBranchDecor() {
  return (
    <View style={styles.pineWrap} pointerEvents="none">
      <Svg width={118} height={92} viewBox="0 0 118 92" fill="none">
        <Path
          d="M116 4C94 14 74 22 50 32"
          stroke="#264D3B"
          strokeWidth={5}
          strokeLinecap="round"
        />
        <Path
          d="M114 14C96 26 84 36 66 48"
          stroke="#2D6A4F"
          strokeWidth={4}
          strokeLinecap="round"
        />
        <Path
          d="M95 14L82 4M84 19L69 10M74 24L59 18M63 28L51 24M104 22L96 36M92 30L86 44M82 37L74 52"
          stroke="#3B7A57"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <Line x1="76" y1="24" x2="76" y2="39" stroke="#D4A359" strokeWidth={1.3} />
        <Circle cx="76" cy="46" r="9.5" fill="#D4A359" />
        <Circle cx="73" cy="43" r="2.6" fill="#F8E2B0" opacity={0.75} />
        <Line x1="98" y1="30" x2="98" y2="49" stroke="#D4A359" strokeWidth={1.3} />
        <Circle cx="98" cy="58" r="11" fill="#A62C2B" />
        <Circle cx="94.5" cy="54.5" r="3" fill="#F29B9B" opacity={0.65} />
      </Svg>
    </View>
  );
}

export function LoyaltyCard({
  stamps,
  freeCups,
  newYearMode,
}: LoyaltyCardProps) {
  const { t } = useLanguage();
  const clampedStamps = Math.max(0, Math.min(5, stamps));

  const getStampLabel = (idx: number) =>
    t("loyalty.stampA11y", {
      index: idx + 1,
      state:
        clampedStamps > idx
          ? t("loyalty.stampFilled")
          : t("loyalty.stampEmpty"),
    });

  return (
    <View style={styles.card}>
      {newYearMode && <PineBranchDecor />}

      <View style={styles.headerRow}>
        <Text style={styles.cardTitle}>
          {newYearMode
            ? t("loyalty.cardTitleNY", { stamps: clampedStamps })
            : t("loyalty.cardTitle", { stamps: clampedStamps })}
        </Text>
      </View>

      <View style={styles.row}>
        {[0, 1, 2].map((idx) => (
          <StampCircle
            key={idx}
            index={idx}
            filled={clampedStamps > idx}
            a11yLabel={getStampLabel(idx)}
          />
        ))}
      </View>

      <View style={styles.rowBottom}>
        <View style={styles.rowBottomLeft}>
          {[3, 4].map((idx) => (
            <StampCircle
              key={idx}
              index={idx}
              filled={clampedStamps > idx}
              a11yLabel={getStampLabel(idx)}
            />
          ))}
        </View>

        <View
          style={[
            styles.sixthBadge,
            freeCups > 0 ? styles.sixthBadgeUnlocked : styles.sixthBadgeDefault,
          ]}
        >
          <Text style={styles.sixthBadgeText}>
            {freeCups > 0 ? `🎁 ${freeCups} × 0 ₸` : t("loyalty.sixthZero")}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: PALETTE.espresso,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 20,
    overflow: "hidden",
    shadowColor: "#1E1613",
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  pineWrap: {
    position: "absolute",
    top: -4,
    right: -6,
  },
  headerRow: {
    marginBottom: 16,
  },
  cardTitle: {
    color: "#E8DDD2",
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 14,
  },
  rowBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowBottomLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  stampCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  stampFilled: {
    backgroundColor: PALETTE.caramel,
    shadowColor: PALETTE.caramelLight,
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  stampEmpty: {
    backgroundColor: PALETTE.espressoSecondary,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#655348",
  },
  stampNumber: {
    color: "#7E6B5F",
    fontSize: 14,
    fontWeight: "600",
  },
  sixthBadge: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
  },
  sixthBadgeDefault: {
    backgroundColor: PALETTE.caramel,
  },
  sixthBadgeUnlocked: {
    backgroundColor: PALETTE.evergreen,
  },
  sixthBadgeText: {
    color: "#FAF6F0",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});
