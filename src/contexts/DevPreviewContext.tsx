import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { demoApi } from "@/lib/demoData";
import {
  DEFAULT_SANDBOX_GUEST,
  setDevSandboxActive,
  setImpersonatedUserId,
  type SandboxGuestState,
} from "@/lib/devSandbox";
import type { DevUserRecord } from "@/types/database";

export type PreviewRole = "guest" | "barista" | "owner";

interface EnterPreviewOptions {
  sandbox?: boolean;
  targetUser?: DevUserRecord | null;
}

interface DevPreviewContextValue {
  previewRole: PreviewRole | null;
  sandboxMode: boolean;
  impersonatedUser: DevUserRecord | null;
  sandboxGuest: SandboxGuestState;
  enterPreview: (role: PreviewRole, options?: EnterPreviewOptions) => void;
  exitPreview: () => void;
  setSandboxMode: (enabled: boolean) => void;
  updateSandboxGuest: (patch: Partial<SandboxGuestState>) => void;
  triggerSandboxConfetti: () => void;
}

const DevPreviewContext = createContext<DevPreviewContextValue | null>(null);

export function DevPreviewProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = useAuth();
  const router = useRouter();

  const [previewRole, setPreviewRole] = useState<PreviewRole | null>(null);
  const [sandboxMode, setSandboxModeState] = useState<boolean>(true);
  const [impersonatedUser, setImpersonatedUser] =
    useState<DevUserRecord | null>(null);
  const [sandboxGuest, setSandboxGuest] = useState<SandboxGuestState>(
    DEFAULT_SANDBOX_GUEST
  );

  useEffect(() => {
    if (profile?.role !== "developer") {
      setDevSandboxActive(false);
      setImpersonatedUserId(null);
      setPreviewRole(null);
      setSandboxModeState(true);
      setImpersonatedUser(null);
    }
  }, [profile?.role]);

  const enterPreview = useCallback(
    (role: PreviewRole, options?: EnterPreviewOptions) => {
      const nextSandbox = options?.targetUser
        ? false
        : options?.sandbox ?? sandboxMode;
      const nextTarget = nextSandbox
        ? null
        : options?.targetUser !== undefined
        ? options.targetUser
        : role === "guest"
        ? impersonatedUser
        : null;

      setDevSandboxActive(nextSandbox);
      setImpersonatedUserId(role === "guest" ? nextTarget?.id ?? null : null);

      if (nextSandbox) {
        demoApi.syncSandboxCard(
          sandboxGuest.stamps,
          sandboxGuest.freeCups,
          sandboxGuest.cardCode,
          sandboxGuest.guestName
        );
      }

      setSandboxModeState(nextSandbox);
      setImpersonatedUser(role === "guest" ? nextTarget : null);
      setPreviewRole(role);

      if (role === "owner") {
        router.replace("/(owner)");
      } else if (role === "barista") {
        router.replace("/(barista)");
      } else {
        router.replace("/(guest)");
      }
    },
    [impersonatedUser, router, sandboxGuest, sandboxMode]
  );

  const exitPreview = useCallback(() => {
    setDevSandboxActive(false);
    setImpersonatedUserId(null);
    setPreviewRole(null);
    setImpersonatedUser(null);
    router.replace("/(developer)");
  }, [router]);

  const setSandboxMode = useCallback(
    (enabled: boolean) => {
      setDevSandboxActive(enabled);
      if (enabled) {
        setImpersonatedUserId(null);
        setImpersonatedUser(null);
        demoApi.syncSandboxCard(
          sandboxGuest.stamps,
          sandboxGuest.freeCups,
          sandboxGuest.cardCode,
          sandboxGuest.guestName
        );
      }
      setSandboxModeState(enabled);
    },
    [sandboxGuest]
  );

  const updateSandboxGuest = useCallback(
    (patch: Partial<SandboxGuestState>) => {
      setSandboxGuest((prev) => {
        const next = { ...prev, ...patch };
        demoApi.syncSandboxCard(
          next.stamps,
          next.freeCups,
          next.cardCode,
          next.guestName
        );
        return next;
      });
    },
    []
  );

  const triggerSandboxConfetti = useCallback(() => {
    setSandboxGuest((prev) => ({
      ...prev,
      confettiNonce: prev.confettiNonce + 1,
    }));
  }, []);

  return (
    <DevPreviewContext.Provider
      value={{
        previewRole,
        sandboxMode,
        impersonatedUser,
        sandboxGuest,
        enterPreview,
        exitPreview,
        setSandboxMode,
        updateSandboxGuest,
        triggerSandboxConfetti,
      }}
    >
      {children}
    </DevPreviewContext.Provider>
  );
}

export function useDevPreview(): DevPreviewContextValue {
  const ctx = useContext(DevPreviewContext);
  if (!ctx) {
    throw new Error("useDevPreview must be used within DevPreviewProvider");
  }
  return ctx;
}
