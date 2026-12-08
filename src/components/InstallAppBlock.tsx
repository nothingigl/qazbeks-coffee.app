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
  Download,
  PlusSquare,
  Share,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import {
  APK_DOWNLOAD_URL,
  IS_APK_PUBLISHED,
  openExternalUrl,
} from "@/constants/links";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Compact "Установить приложение" block for Android (.apk + PWA prompt) & iPhone (Safari guide).
 * Automatically hidden on native apps or when already running in standalone PWA mode.
 * Protects guests from 404 when IS_APK_PUBLISHED is false by offering 1-click PWA install modal.
 */
export function InstallAppBlock({ compact = false }: { compact?: boolean }) {
  const { colors } = useTheme();
  const [isVisible, setIsVisible] = useState(false);
  const [platformType, setPlatformType] = useState<"ios" | "android" | "desktop">(
    "desktop"
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [iosModalOpen, setIosModalOpen] = useState(false);
  const [apkPendingModalOpen, setApkPendingModalOpen] = useState(false);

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

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  if (!isVisible) return null;

  const handlePwaInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    try {
      await deferredPrompt.userChoice;
    } finally {
      setDeferredPrompt(null);
      setApkPendingModalOpen(false);
    }
  };

  const handleAndroidApkPress = () => {
    if (IS_APK_PUBLISHED) {
      openExternalUrl(APK_DOWNLOAD_URL);
      return;
    }
    setApkPendingModalOpen(true);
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
            <>
              <Pressable
                style={({ pressed }) => [
                  styles.btn,
                  {
                    backgroundColor: colors.cardElevated,
                    borderColor: colors.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
                onPress={handleAndroidApkPress}
              >
                <Download size={15} color={colors.accent} />
                <Text style={[styles.btnText, { color: colors.text }]}>
                  Скачать для Android (.apk)
                </Text>
              </Pressable>

              {deferredPrompt ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.btn,
                    {
                      backgroundColor: colors.evergreen,
                      borderColor: colors.evergreen,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                  onPress={handlePwaInstall}
                >
                  <Sparkles size={15} color="#FAF6F0" />
                  <Text style={[styles.btnText, { color: "#FAF6F0" }]}>
                    Установить быстро (PWA)
                  </Text>
                </Pressable>
              ) : null}
            </>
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
              onPress={() => setIosModalOpen(true)}
            >
              <PlusSquare size={15} color={colors.accent} />
              <Text style={[styles.btnText, { color: colors.text }]}>
                Установить на iPhone
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Android APK Coming Soon / Instant PWA Fallback Modal (prevents 404) */}
      <Modal
        visible={apkPendingModalOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setApkPendingModalOpen(false)}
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
              onPress={() => setApkPendingModalOpen(false)}
              hitSlop={10}
            >
              <X size={18} color={colors.text} />
            </Pressable>

            <View
              style={[
                styles.modalBadge,
                { backgroundColor: colors.evergreenSoft },
              ]}
            >
              <Sparkles size={15} color={colors.evergreen} />
              <Text style={[styles.modalBadgeText, { color: colors.evergreen }]}>
                Установка в 1 клик
              </Text>
            </View>

            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Android (.apk) готовится
            </Text>
            <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
              APK-файл готовится к выпуску — сейчас вы можете установить
              приложение в 1 клик через кнопку «Установить быстро (PWA)».
            </Text>

            {deferredPrompt ? (
              <Pressable
                style={[styles.doneBtn, { backgroundColor: colors.evergreen }]}
                onPress={handlePwaInstall}
              >
                <Text style={styles.doneBtnText}>Установить быстро (PWA)</Text>
              </Pressable>
            ) : (
              <View
                style={[
                  styles.hintBox,
                  { backgroundColor: colors.cardElevated },
                ]}
              >
                <Text style={[styles.hintText, { color: colors.textSecondary }]}>
                  В браузере Chrome нажмите меню «⋮» справа вверху и выберите
                  «Добавить на главный экран» или «Установить приложение».
                </Text>
              </View>
            )}

            <Pressable
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: colors.cardElevated,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => setApkPendingModalOpen(false)}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                Закрыть
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* iPhone Safari Add to Home Screen Modal */}
      <Modal
        visible={iosModalOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setIosModalOpen(false)}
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
              onPress={() => setIosModalOpen(false)}
              hitSlop={10}
            >
              <X size={18} color={colors.text} />
            </Pressable>

            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Установка на iPhone
            </Text>
            <Text style={[styles.modalSub, { color: colors.textMuted }]}>
              Приложение откроется на весь экран без адресной строки Safari
            </Text>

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

            <Pressable
              style={[styles.doneBtn, { backgroundColor: colors.accent }]}
              onPress={() => setIosModalOpen(false)}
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
  modalBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 8,
  },
  modalBadgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: "800",
    marginTop: 4,
  },
  modalSub: {
    fontSize: 13,
    marginTop: 8,
    lineHeight: 19,
  },
  hintBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
  },
  hintText: {
    fontSize: 12,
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
  secondaryBtn: {
    marginTop: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
