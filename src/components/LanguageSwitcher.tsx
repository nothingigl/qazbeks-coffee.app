import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { LANGUAGE_OPTIONS } from "@/i18n/translations";
import { PALETTE } from "@/constants/theme";
import { triggerHapticSelection } from "@/lib/haptics";

interface LanguageSwitcherProps {
  compact?: boolean;
}

/**
 * Sleek segmented KZ · RU · EN switcher in QAZBEK'S COFFEE 60/30/10 palette.
 * Adapts automatically to Light & Dark themes.
 */
export function LanguageSwitcher({ compact = false }: LanguageSwitcherProps) {
  const { colors, isDark } = useTheme();
  const { lang, setLang } = useLanguage();

  return (
    <View
      style={[
        styles.wrap,
        compact && styles.wrapCompact,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
      accessibilityRole="radiogroup"
    >
      {LANGUAGE_OPTIONS.map((opt) => {
        const active = lang === opt.code;
        return (
          <Pressable
            key={opt.code}
            onPress={() => {
              if (!active) {
                triggerHapticSelection();
                setLang(opt.code);
              }
            }}
            style={[
              styles.pill,
              compact && styles.pillCompact,
              active && {
                backgroundColor: isDark ? PALETTE.caramel : PALETTE.espresso,
              },
            ]}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
          >
            <Text
              style={[
                styles.text,
                compact && styles.textCompact,
                {
                  color: active ? "#FAF6F0" : colors.textSecondary,
                },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  wrapCompact: {
    padding: 2,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  pillCompact: {
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  text: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  textCompact: {
    fontSize: 11,
  },
});
