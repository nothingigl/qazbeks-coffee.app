import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DARK_COLORS, LIGHT_COLORS, type AppColors } from "@/constants/theme";

const THEME_STORAGE_KEY = "qazbeks_theme_mode_v1";
const NEW_YEAR_STORAGE_KEY = "qazbeks_new_year_mode_v1";

interface ThemeContextValue {
  isDark: boolean;
  colors: AppColors;
  newYearMode: boolean;
  toggleDarkMode: () => void;
  setDarkMode: (value: boolean) => void;
  toggleNewYearMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);
  const [newYearMode, setNewYearMode] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [savedTheme, savedNY] = await Promise.all([
          AsyncStorage.getItem(THEME_STORAGE_KEY),
          AsyncStorage.getItem(NEW_YEAR_STORAGE_KEY),
        ]);
        if (savedTheme === "dark") setIsDark(true);
        if (savedNY === "false") setNewYearMode(false);
      } catch {
        // Use defaults
      }
    })();
  }, []);

  const setDarkMode = (value: boolean) => {
    setIsDark(value);
    AsyncStorage.setItem(THEME_STORAGE_KEY, value ? "dark" : "light").catch(
      () => {}
    );
  };

  const toggleDarkMode = () => setDarkMode(!isDark);

  const toggleNewYearMode = () => {
    setNewYearMode((prev) => {
      const next = !prev;
      AsyncStorage.setItem(NEW_YEAR_STORAGE_KEY, String(next)).catch(() => {});
      return next;
    });
  };

  return (
    <ThemeContext.Provider
      value={{
        isDark,
        colors: isDark ? DARK_COLORS : LIGHT_COLORS,
        newYearMode,
        toggleDarkMode,
        setDarkMode,
        toggleNewYearMode,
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
