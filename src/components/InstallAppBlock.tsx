import React, { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Pure PWA installation block for Android (instant 1-click Chrome PWA prompt + guide fallback)
 * and iPhone (Safari Add to Home Screen guide).
 * Automatically hidden when already running in standalone PWA mode.
 */
export function InstallAppBlock({ compact = false }: { compact?: boolean }) {
  const { colors } = useTheme();
  const [isVisible, setIsVisible] = useState(false);
  const [platformType, setPlatformType] = useState<"ios" | "android" | "desktop">(
    "desktop"
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [guideModal, setGuideModal] = useState<"ios" | "android" | null>(null);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") {
      return;
    }

    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      (window.navigator as any)?.standalone === true;

    if (isStandalone) {
      setIsVisible(false);
      return;
    }

    const ua = window.navigator.userAgent || "";
    if (/iPhone|iPad|iPod/i.test(ua)) {
      setPlatformType("ios");
    } else if (/Android/i.test(ua)) {
      setPlatformType("android");
    } else {
      setPlatformType("desktop");
    }

    setIsVisible(true);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsVisible(false);
      setDeferredPrompt(null);
      setGuideModal(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  if (!isVisible) return null;

  const handleAndroidInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } finally {
        setDeferredPrompt(null);
      }
      return;
    }
    setGuideModal("android");
  };

  const showAndroid = platformType === "android" || platformType === "desktop";
  const showIos = platformType === "ios" || platformType === "desktop";

  return (
    <>
      <View
        style={[
          styles.card,
          compact && styles.cardCompact,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.headerRow}>
          <Smartphone size={16} color={colors.accent} />
          <Text style={[styles.title, { color: colors.text }]}>
            Установить приложение
          </Text>
        </View>

        <View style={styles.buttonsWrap}>
          {showAndroid ? (
            <Pressable
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: deferredPrompt
                    ? colors.evergreen
                    : colors.cardElevated,
                  borderColor: deferredPrompt
                    ? colors.evergreen
                    : colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
              onPress={handleAndroidInstall}
            >
              <Sparkles
                size={15}
                color={deferredPrompt ? "#FAF6F0" : colors.accent}
              />
              <Text
                style={[
                  styles.btnText,
                  { color: deferredPrompt ? "#FAF6F0" : colors.text },
                ]}
              >
                {platformType === "android"
                  ? "Установить на Android"
                  : "Установить приложение (Android / ПК)"}
              </Text>
            </Pressable>
          ) : null}

          {showIos ? (
            <Pressable
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: colors.cardElevated,
                  borderColor: colors.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
              onPress={() => setGuideModal("ios")}
            >
              <PlusSquare size={15} color={colors.accent} />
              <Text style={[styles.btnText, { color: colors.text }]}>
                Установить на iPhone
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Step-by-step PWA install modal for iPhone Safari & Android Chrome */}
      <Modal
        visible={guideModal !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setGuideModal(null)}
      >
        <View style={styles.backdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Pressable
              style={[styles.closeBtn, { backgroundColor: colors.cardElevated }]}
              onPress={() => setGuideModal(null)}
              hitSlop={10}
            >
              <X size={18} color={colors.text} />
            </Pressable>

            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {guideModal === "ios"
                ? "Установка на iPhone"
                : "Установка на Android"}
            </Text>
            <Text style={[styles.modalSub, { color: colors.textMuted }]}>
              Приложение откроется на весь экран без адресной строки и будет
              обновляться автоматически
            </Text>

            {guideModal === "ios" ? (
              <View style={styles.steps}>
                <View
                  style={[
                    styles.stepRow,
                    { backgroundColor: colors.cardElevated },
                  ]}
                >
                  <View
                    style={[styles.stepNum, { backgroundColor: colors.accent }]}
                  >
                    <Text style={styles.stepNumText}>1</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.stepText, { color: colors.text }]}>
                      Нажмите кнопку «Поделиться» внизу браузера Safari
                    </Text>
                  </View>
                  <Share size={17} color={colors.accent} />
                </View>

                <View
                  style={[
                    styles.stepRow,
                    { backgroundColor: colors.cardElevated },
                  ]}
                >
                  <View
                    style={[styles.stepNum, { backgroundColor: colors.accent }]}
                  >
                    <Text style={styles.stepNumText}>2</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.stepText, { color: colors.text }]}>
                      Пролистайте вниз и выберите «На экран Домой»
                    </Text>
                  </View>
                  <PlusSquare size={17} color={colors.accent} />
                </View>

                <View
                  style={[
                    styles.stepRow,
                    { backgroundColor: colors.cardElevated },
                  ]}
                >
                  <View
                    style={[styles.stepNum, { backgroundColor: colors.accent }]}
                  >
                    <Text style={styles.stepNumText}>3</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.stepText, { color: colors.text }]}>
                      Нажмите «Добавить» в правом верхнем углу
                    </Text>
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.steps}>
                <View
                  style={[
                    styles.stepRow,
                    { backgroundColor: colors.cardElevated },
                  ]}
                >
                  <View
                    style={[styles.stepNum, { backgroundColor: colors.accent }]}
                  >
                    <Text style={styles.stepNumText}>1</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.stepText, { color: colors.text }]}>
                      Нажмите на меню «⋮» в правом верхнем углу браузера Chrome
                    </Text>
                  </View>
                  <MoreVertical size={17} color={colors.accent} />
                </View>

                <View
                  style={[
                    styles.stepRow,
                    { backgroundColor: colors.cardElevated },
                  ]}
                >
                  <View
                    style={[styles.stepNum, { backgroundColor: colors.accent }]}
                  >
                    <Text style={styles.stepNumText}>2</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.stepText, { color: colors.text }]}>
                      Выберите «Установить приложение» или «Добавить на главный
                      экран»
                    </Text>
                  </View>
                  <PlusSquare size={17} color={colors.accent} />
                </View>

                <View
                  style={[
                    styles.stepRow,
                    { backgroundColor: colors.cardElevated },
                  ]}
                >
                  <View
                    style={[styles.stepNum, { backgroundColor: colors.accent }]}
                  >
                    <Text style={styles.stepNumText}>3</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.stepText, { color: colors.text }]}>
                      Нажмите «Установить» — иконка QAZBEK&apos;S появится на
                      экране
                    </Text>
                  </View>
                </View>
              </View>
            )}

            <Pressable
              style={[styles.doneBtn, { backgroundColor: colors.accent }]}
              onPress={() => setGuideModal(null)}
            >
              <Text style={styles.doneBtnText}>Понятно</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  cardCompact: {
    padding: 14,
    borderRadius: 18,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
  },
  buttonsWrap: {
    gap: 8,
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 13,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  btnText: {
    fontSize: 13,
    fontWeight: "700",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(20, 15, 13, 0.72)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1,
    padding: 22,
  },
  closeBtn: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: "800",
    marginTop: 4,
  },
  modalSub: {
    fontSize: 13,
    marginTop: 6,
    lineHeight: 18,
  },
  steps: {
    marginTop: 16,
    gap: 10,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumText: {
    color: "#FAF6F0",
    fontSize: 12,
    fontWeight: "800",
  },
  stepText: {
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
  doneBtn: {
    marginTop: 18,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
  },
  doneBtnText: {
    color: "#FAF6F0",
    fontSize: 15,
    fontWeight: "700",
  },
});
