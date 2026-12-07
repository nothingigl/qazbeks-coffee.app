import React from "react";
import { Pressable, StyleSheet } from "react-native";
import { Moon, Sun } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { triggerHapticSelection } from "@/lib/haptics";

interface ThemeToggleButtonProps {
  size?: number;
}

export function ThemeToggleButton({ size = 36 }: ThemeToggleButtonProps) {
  const { colors, isDark, toggleDarkMode } = useTheme();

  const handlePress = () => {
    triggerHapticSelection();
    toggleDarkMode();
  };

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={8}
      accessibilityLabel={
        isDark ? "Включить светлую тему" : "Включить тёмную тему"
      }
      style={({ pressed }) => [
        styles.btn,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      {isDark ? (
        <Sun size={17} color={colors.accent} />
      ) : (
        <Moon size={17} color={colors.text} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
