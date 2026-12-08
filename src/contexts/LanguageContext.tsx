import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DEFAULT_LANGUAGE,
  translate,
  type AppLanguage,
  type TranslationKey,
} from "@/i18n/translations";

const LANG_STORAGE_KEY = "qazbeks_language_v1";

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  t: (
    key: TranslationKey,
    params?: Record<string, string | number>
  ) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function isValidLang(value: string | null): value is AppLanguage {
  return value === "kz" || value === "ru" || value === "en";
}

function readLangSyncWeb(): AppLanguage {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return DEFAULT_LANGUAGE;
  }
  try {
    const saved = window.localStorage?.getItem(LANG_STORAGE_KEY) ?? null;
    return isValidLang(saved) ? saved : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

function writeLangStorage(value: AppLanguage): void {
  if (Platform.OS === "web") {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(LANG_STORAGE_KEY, value);
      }
    } catch {
      // Ignore storage errors in private browsing
    }
    return;
  }
  AsyncStorage.setItem(LANG_STORAGE_KEY, value).catch(() => {});
}

export function LanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<AppLanguage>(readLangSyncWeb);

  useEffect(() => {
    if (Platform.OS === "web") return;
    AsyncStorage.getItem(LANG_STORAGE_KEY)
      .then((saved) => {
        if (isValidLang(saved)) {
          setLangState(saved);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    document.documentElement.lang = lang === "kz" ? "kk" : lang;
  }, [lang]);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    writeLangStorage(next);
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(lang, key, params),
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}
