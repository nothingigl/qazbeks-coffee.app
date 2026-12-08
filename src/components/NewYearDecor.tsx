import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { PALETTE } from "@/constants/theme";
import { useLanguage } from "@/contexts/LanguageContext";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const USE_NATIVE_DRIVER = Platform.OS !== "web";

/** Thin twinkling warm-gold fairy lights garland under the status bar */
export function NewYearGarland() {
  const glowA = useRef(new Animated.Value(0.45)).current;
  const glowB = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loopA = Animated.loop(
      Animated.sequence([
        Animated.timing(glowA, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(glowA, {
          toValue: 0.35,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const loopB = Animated.loop(
      Animated.sequence([
        Animated.timing(glowB, {
          toValue: 0.35,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(glowB, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    loopA.start();
    loopB.start();
    return () => {
      loopA.stop();
      loopB.stop();
    };
  }, [glowA, glowB]);

  const bulbsA = [28, 108, 192, 276, 352];
  const bulbsB = [68, 148, 234, 316];

  return (
    <View style={styles.garlandWrap} pointerEvents="none">
      <Svg width="100%" height={28} viewBox="0 0 380 28" preserveAspectRatio="none">
        <Path
          d="M0 4 Q95 26 190 8 Q285 26 380 4"
          stroke="#BFA995"
          strokeWidth={1.2}
          fill="none"
        />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: glowA }]}>
        <Svg width="100%" height={28} viewBox="0 0 380 28" preserveAspectRatio="none">
          {bulbsA.map((x, idx) => (
            <React.Fragment key={x}>
              <Circle cx={x} cy={idx % 2 === 0 ? 13 : 16} r={5} fill="#F5D08A" opacity={0.32} />
              <Circle cx={x} cy={idx % 2 === 0 ? 13 : 16} r={2.5} fill="#F7D794" />
            </React.Fragment>
          ))}
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: glowB }]}>
        <Svg width="100%" height={28} viewBox="0 0 380 28" preserveAspectRatio="none">
          {bulbsB.map((x, idx) => (
            <React.Fragment key={x}>
              <Circle cx={x} cy={idx % 2 === 0 ? 17 : 12} r={5} fill="#E09A64" opacity={0.3} />
              <Circle cx={x} cy={idx % 2 === 0 ? 17 : 12} r={2.5} fill="#FFE6B3" />
            </React.Fragment>
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Compact light pill countdown to New Year 2027 */
export function NewYearCountdownPill({ isDark }: { isDark: boolean }) {
  const { t } = useLanguage();
  const [label, setLabel] = useState("");

  useEffect(() => {
    const compute = () => {
      const target = new Date("2027-01-01T00:00:00+05:00").getTime();
      const diff = Math.max(0, target - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      if (days > 0) {
        setLabel(t("ny.countdownDays", { days, hours }));
      } else {
        const mins = Math.floor((diff / (1000 * 60)) % 60);
        setLabel(t("ny.countdownHours", { hours, mins }));
      }
    };
    compute();
    const timer = setInterval(compute, 60_000);
    return () => clearInterval(timer);
  }, [t]);

  return (
    <View
      style={[
        styles.countdownPill,
        {
          backgroundColor: isDark ? PALETTE.espressoSecondary : PALETTE.cardWhite,
          borderColor: isDark ? "#3D2F28" : PALETTE.divider,
        },
      ]}
    >
      <Text style={styles.treeIcon}>🎄</Text>
      <Text
        style={[
          styles.countdownText,
          { color: isDark ? PALETTE.oatCream : PALETTE.espresso },
        ]}
      >
        {label || t("ny.countdownFallback")}
      </Text>
    </View>
  );
}

/** Subtle floating snowflakes overlay (web & native safe) */
function SnowflakeDot({
  left,
  size,
  duration,
  delay,
}: {
  left: number;
  size: number;
  duration: number;
  delay: number;
}) {
  const translateY = useRef(new Animated.Value(-20)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(translateY, {
          toValue: 760,
          duration,
          easing: Easing.linear,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(translateY, {
          toValue: -20,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [delay, duration, translateY]);

  return (
    <Animated.View
      style={{
        position: "absolute",
        left,
        top: 0,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: "#E5D8C8",
        opacity: 0.55,
        transform: [{ translateY }],
      }}
    />
  );
}

export function SubtleSnowfall() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: ((i * 73) % Math.max(320, SCREEN_WIDTH - 24)) + 8,
        size: (i % 3) * 2 + 3,
        duration: 7000 + (i % 5) * 1400,
        delay: i * 480,
      })),
    []
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {flakes.map((f) => (
        <SnowflakeDot
          key={f.id}
          left={f.left}
          size={f.size}
          duration={f.duration}
          delay={f.delay}
        />
      ))}
    </View>
  );
}

/** Festive confetti burst triggered when the 5th stamp unlocks a free cup */
function ConfettiPiece({
  startX,
  color,
  delay,
}: {
  startX: number;
  color: string;
  delay: number;
}) {
  const y = useRef(new Animated.Value(-20)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const anim = Animated.parallel([
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(y, {
          toValue: 560,
          duration: 1900,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.sequence([
        Animated.delay(delay + 1300),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 600,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, opacity, y]);

  return (
    <Animated.View
      style={{
        position: "absolute",
        top: 0,
        left: startX,
        width: 8,
        height: 12,
        borderRadius: 2,
        backgroundColor: color,
        opacity,
        transform: [{ translateY: y }],
      }}
    />
  );
}

export function FestiveConfetti({ visible }: { visible: boolean }) {
  const pieces = useMemo(() => {
    const palette = [
      PALETTE.caramel,
      PALETTE.caramelLight,
      PALETTE.evergreen,
      PALETTE.gold,
      "#D94B4B",
    ];
    return Array.from({ length: 24 }, (_, i) => ({
      id: i,
      startX: ((i * 47) % Math.max(300, SCREEN_WIDTH - 20)) + 10,
      color: palette[i % palette.length],
      delay: (i % 6) * 90,
    }));
  }, []);

  if (!visible) return null;

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 50 }]} pointerEvents="none">
      {pieces.map((p) => (
        <ConfettiPiece
          key={p.id}
          startX={p.startX}
          color={p.color}
          delay={p.delay}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  garlandWrap: {
    width: "100%",
    height: 28,
    overflow: "hidden",
  },
  countdownPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    gap: 6,
    shadowColor: "#1E1613",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  treeIcon: {
    fontSize: 13,
  },
  countdownText: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
});
