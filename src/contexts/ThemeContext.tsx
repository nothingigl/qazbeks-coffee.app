import React, { createContext, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DARK_COLORS, LIGHT_COLORS, type AppColors } from "@/constants/theme";
import { useAppSettings } from "@/contexts/AppSettingsContext";

const THEME_STORAGE_KEY = "qazbeks_theme_mode_v1";
const NEW_YEAR_STORAGE_KEY = "qazbeks_new_year_mode_v1";

export type ThemeMode = "light" | "dark";

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: AppColors;
  newYearMode: boolean;
  isNewYearForced: boolean;
  toggleDarkMode: () => void;
  setDarkMode: (value: boolean) => void;
  toggleNewYearMode: () => void;
  setNewYearModeLocal: (value: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

async function readStorage(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      return typeof window !== "undefined" && window.localStorage
        ? window.localStorage.getItem(key)
        : null;
    } catch {
      return null;
    }
  }
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  if (Platform.OS === "web") {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Ignore
    }
    return;
  }
  AsyncStorage.setItem(key, value).catch(() => {});
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useAppSettings();
  const [isDark, setIsDark] = useState(false);
  const [localNewYearMode, setLocalNewYearMode] = useState(true);

  useEffect(() => {
    (async () => {
      const [savedTheme, savedNY] = await Promise.all([
        readStorage(THEME_STORAGE_KEY),
        readStorage(NEW_YEAR_STORAGE_KEY),
      ]);
      if (savedTheme === "dark") setIsDark(true);
      if (savedNY === "false") setLocalNewYearMode(false);
    })();
  }, []);

  // Keep browser status-bar theme-color & document background synced with active theme
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const activeColors = isDark ? DARK_COLORS : LIGHT_COLORS;
    document.body.style.backgroundColor = activeColors.outerBg;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", activeColors.bg);
    }
  }, [isDark]);

  const setDarkMode = (value: boolean) => {
    setIsDark(value);
    writeStorage(THEME_STORAGE_KEY, value ? "dark" : "light");
  };

  const toggleDarkMode = () => setDarkMode(!isDark);

  const setNewYearModeLocal = (value: boolean) => {
    setLocalNewYearMode(value);
    writeStorage(NEW_YEAR_STORAGE_KEY, String(value));
  };

  const toggleNewYearMode = () => {
    setNewYearModeLocal(!localNewYearMode);
  };

  const isNewYearForced = settings.force_new_year_mode !== "auto";
  const newYearMode =
    settings.force_new_year_mode === "on"
      ? true
      : settings.force_new_year_mode === "off"
      ? false
      : localNewYearMode;

  return (
    <ThemeContext.Provider
      value={{
        mode: isDark ? "dark" : "light",
        isDark,
        colors: isDark ? DARK_COLORS : LIGHT_COLORS,
        newYearMode,
        isNewYearForced,
        toggleDarkMode,
        setDarkMode,
        toggleNewYearMode,
        setNewYearModeLocal,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
