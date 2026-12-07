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
 * Unified QAZBEK'S COFFEE brand logo component.
 * Uses assets/images/logo.png as the primary source with graceful SVG fallback.
 */
export function BrandLogo({
  size = 44,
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
        {
          width: size,
          height: size,
          borderRadius: radius,
          overflow: "hidden",
        },
        style,
      ]}
    >
      <Image
        source={BRAND_LOGO_ASSET}
        style={{ width: size, height: size }}
        resizeMode="cover"
        onError={() => setFailed(true)}
        accessibilityLabel="Логотип QAZBEK'S COFFEE"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: "center",
    justifyContent: "center",
  },
});
