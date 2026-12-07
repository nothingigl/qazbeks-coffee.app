import { Platform } from "react-native";

/**
 * Web-safe wrapper around expo-haptics.
 * Never imports or invokes native haptics on web.
 */
export function triggerHapticSelection(): void {
  if (Platform.OS === "web") return;
  try {
    const Haptics = require("expo-haptics");
    Haptics.selectionAsync().catch(() => {});
  } catch {
    // Ignore unsupported platform
  }
}

export function triggerHapticImpact(
  style: "light" | "medium" | "heavy" = "light"
): void {
  if (Platform.OS === "web") return;
  try {
    const Haptics = require("expo-haptics");
    const map = {
      light: Haptics.ImpactFeedbackStyle.Light,
      medium: Haptics.ImpactFeedbackStyle.Medium,
      heavy: Haptics.ImpactFeedbackStyle.Heavy,
    };
    Haptics.impactAsync(map[style]).catch(() => {});
  } catch {
    // Ignore
  }
}

export function triggerHapticNotification(
  type: "success" | "warning" | "error" = "success"
): void {
  if (Platform.OS === "web") return;
  try {
    const Haptics = require("expo-haptics");
    const map = {
      success: Haptics.NotificationFeedbackType.Success,
      warning: Haptics.NotificationFeedbackType.Warning,
      error: Haptics.NotificationFeedbackType.Error,
    };
    Haptics.notificationAsync(map[type]).catch(() => {});
  } catch {
    // Ignore
  }
}
