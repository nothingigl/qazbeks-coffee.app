import React, { useEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { RefreshCw } from "lucide-react-native";
import { PALETTE } from "@/constants/theme";
import { useLanguage } from "@/contexts/LanguageContext";

/**
 * Registers the Service Worker on Web/PWA, checks for new versions on app focus
 * and every 5 minutes, and displays a sleek update banner when a new deploy is ready.
 */
export function PwaUpdateBanner() {
  const { t } = useLanguage();
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const refreshingRef = useRef(false);

  useEffect(() => {
    if (
      Platform.OS !== "web" ||
      typeof window === "undefined" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    let registration: ServiceWorkerRegistration | null = null;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const handleControllerChange = () => {
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      handleControllerChange
    );

    const trackInstalling = (worker: ServiceWorker) => {
      worker.addEventListener("statechange", () => {
        if (
          worker.state === "installed" &&
          navigator.serviceWorker.controller
        ) {
          waitingWorkerRef.current = worker;
          setUpdateAvailable(true);
        }
      });
    };

    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((reg) => {
        registration = reg;

        if (reg.waiting && navigator.serviceWorker.controller) {
          waitingWorkerRef.current = reg.waiting;
          setUpdateAvailable(true);
        }

        reg.addEventListener("updatefound", () => {
          if (reg.installing) {
            trackInstalling(reg.installing);
          }
        });

        // Periodic update check every 5 minutes
        intervalId = setInterval(() => {
          reg.update().catch(() => {});
        }, 5 * 60 * 1000);
      })
      .catch(() => {
        // Ignore SW errors in unsupported private contexts
      });

    // Check for updates whenever the guest switches back to the PWA
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && registration) {
        registration.update().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        handleControllerChange
      );
      document.removeEventListener("visibilitychange", handleVisibility);
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  if (Platform.OS !== "web" || !updateAvailable) return null;

  const handleApplyUpdate = () => {
    if (waitingWorkerRef.current) {
      waitingWorkerRef.current.postMessage({ type: "SKIP_WAITING" });
    } else if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={styles.banner}>
        <View style={styles.left}>
          <RefreshCw size={15} color={PALETTE.caramelLight} />
          <Text style={styles.text}>{t("pwa.updateAvailable")}</Text>
        </View>
        <Pressable style={styles.btn} onPress={handleApplyUpdate}>
          <Text style={styles.btnText}>{t("pwa.updateBtn")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    top: 10,
    left: 14,
    right: 14,
    zIndex: 100,
    alignItems: "center",
  },
  banner: {
    width: "100%",
    maxWidth: 410,
    backgroundColor: PALETTE.espresso,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderWidth: 1,
    borderColor: "#3D2F28",
    shadowColor: "#140F0D",
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  text: {
    color: "#FAF6F0",
    fontSize: 13,
    fontWeight: "600",
    flexShrink: 1,
  },
  btn: {
    backgroundColor: PALETTE.caramel,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 10,
  },
  btnText: {
    color: "#FAF6F0",
    fontSize: 12,
    fontWeight: "700",
  },
});
