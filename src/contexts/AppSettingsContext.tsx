import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { fetchAppSettings, updateAppSettings } from "@/lib/api";
import { DEFAULT_APP_SETTINGS } from "@/lib/devSandbox";
import type { AppSettings } from "@/types/database";

interface AppSettingsContextValue {
  settings: AppSettings;
  loading: boolean;
  refreshSettings: () => Promise<void>;
  saveSettings: (
    patch: Partial<Omit<AppSettings, "id" | "updated_at">>
  ) => Promise<AppSettings>;
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

export function AppSettingsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const next = await fetchAppSettings();
      setSettings(next);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const saveSettings = useCallback(
    async (patch: Partial<Omit<AppSettings, "id" | "updated_at">>) => {
      const updated = await updateAppSettings(patch);
      setSettings(updated);
      return updated;
    },
    []
  );

  return (
    <AppSettingsContext.Provider
      value={{
        settings,
        loading,
        refreshSettings,
        saveSettings,
      }}
    >
      {children}
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings(): AppSettingsContextValue {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) {
    throw new Error("useAppSettings must be used within AppSettingsProvider");
  }
  return ctx;
}
