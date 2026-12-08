import React, { useState } from "react";
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { QLogo } from "@/components/QLogo";
import { useTheme } from "@/contexts/ThemeContext";

const BRAND_LOGO_ASSET = require("../../assets/images/logo.png");

interface BrandLogoProps {
  size?: number;
  rounded?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Unified QAZBEK'S COFFEE official brand logo component.
 * Uses assets/images/logo.png with resizeMode="contain" and soft rounded frame
 * so the circular emblem is never clipped in either light or dark theme.
 */
export function BrandLogo({
  size = 48,
  rounded = true,
  style,
}: BrandLogoProps) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);

  const radius = rounded ? Math.round(size * 0.24) : 0;

  if (failed) {
    return (
      <View
        style={[
          styles.fallback,
          { width: size, height: size, borderRadius: radius },
          style,
        ]}
      >
        <QLogo size={size} color={colors.text} accentColor={colors.bg} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: "#FFFFFF",
          borderColor: colors.border,
        },
        style,
      ]}
    >
      <Image
        source={BRAND_LOGO_ASSET}
        style={{ width: size - 4, height: size - 4 }}
        resizeMode="contain"
        onError={() => setFailed(true)}
        accessibilityLabel="Логотип QAZBEK'S COFFEE"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1,
  },
  fallback: {
    alignItems: "center",
    justifyContent: "center",
  },
});
