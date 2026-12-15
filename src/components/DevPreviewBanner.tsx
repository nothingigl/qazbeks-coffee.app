import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Megaphone,
  Minus,
  Plus,
  SlidersHorizontal,
  Sparkles,
  WifiOff,
} from "lucide-react-native";
import { PALETTE } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import { useDevPreview, type PreviewRole } from "@/contexts/DevPreviewContext";
import { useLanguage } from "@/contexts/LanguageContext";

export function DevPreviewBanner() {
  const { profile } = useAuth();
  const {
    previewRole,
    sandboxMode,
    impersonatedUser,
    sandboxGuest,
    enterPreview,
    exitPreview,
    setSandboxMode,
    updateSandboxGuest,
    triggerSandboxConfetti,
  } = useDevPreview();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [controlsOpen, setControlsOpen] = useState(false);

  if (profile?.role !== "developer" || previewRole === null) {
    return null;
  }

  const roles: { key: PreviewRole; label: string }[] = [
    { key: "guest", label: t("common.guest") },
    { key: "barista", label: t("common.barista") },
    { key: "owner", label: t("common.owner") },
  ];

  const statusLabel = impersonatedUser
    ? `${impersonatedUser.full_name || impersonatedUser.email} (${
        impersonatedUser.card_code || "—"
      })`
    : sandboxMode
    ? t("devPreview.sandboxShort")
    : t("devPreview.liveShort");

  return (
    <View
      style={[
        styles.wrap,
        { paddingTop: Math.max(insets.top, 6) },
      ]}
    >
      <View style={styles.topRow}>
        <Pressable style={styles.backBtn} onPress={exitPreview}>
          <ArrowLeft size={14} color="#FAF6F0" />
          <Text style={styles.backText}>Dev</Text>
        </Pressable>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollRow}
          style={{ flex: 1 }}
        >
          <View style={styles.statusPill}>
            <Text style={styles.statusText} numberOfLines={1}>
              {statusLabel}
            </Text>
          </View>

          {roles.map((r) => {
            const active = previewRole === r.key;
            return (
              <Pressable
                key={r.key}
                onPress={() => enterPreview(r.key)}
                style={[styles.rolePill, active && styles.rolePillActive]}
              >
                <Text
                  style={[
                    styles.roleText,
                    active && styles.roleTextActive,
                  ]}
                >
                  {r.label}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => setSandboxMode(!sandboxMode)}
            style={[
              styles.modePill,
              sandboxMode ? styles.modePillSandbox : styles.modePillLive,
            ]}
          >
            <Text style={styles.modeText}>
              {sandboxMode
                ? t("devPreview.sandboxShort")
                : t("devPreview.liveShort")}
            </Text>
          </Pressable>
        </ScrollView>

        {previewRole === "guest" && sandboxMode ? (
          <Pressable
            onPress={() => setControlsOpen((v) => !v)}
            style={[
              styles.toolsBtn,
              controlsOpen && { backgroundColor: PALETTE.caramel },
            ]}
            accessibilityLabel={t("devPreview.sandboxControls")}
          >
            <SlidersHorizontal size={14} color="#FAF6F0" />
          </Pressable>
        ) : null}
      </View>

      {previewRole === "guest" && sandboxMode && controlsOpen ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.controlsRow}
        >
          <View style={styles.ctrlGroup}>
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                onPress={() => updateSandboxGuest({ stamps: n })}
                style={[
                  styles.stampChip,
                  sandboxGuest.stamps === n && styles.stampChipActive,
                ]}
              >
                <Text style={styles.stampChipText}>{n}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.ctrlGroup}>
            <Pressable
              onPress={() =>
                updateSandboxGuest({
                  freeCups: Math.max(0, sandboxGuest.freeCups - 1),
                })
              }
              style={styles.stepBtn}
            >
              <Minus size={12} color="#FAF6F0" />
            </Pressable>
            <Text style={styles.freeCountText}>
              🎁 {sandboxGuest.freeCups}
            </Text>
            <Pressable
              onPress={() =>
                updateSandboxGuest({ freeCups: sandboxGuest.freeCups + 1 })
              }
              style={styles.stepBtn}
            >
              <Plus size={12} color="#FAF6F0" />
            </Pressable>
          </View>

          <Pressable
            onPress={() =>
              updateSandboxGuest({
                simulateOffline: !sandboxGuest.simulateOffline,
              })
            }
            style={[
              styles.toggleChip,
              sandboxGuest.simulateOffline && styles.toggleChipActive,
            ]}
          >
            <WifiOff size={12} color="#FAF6F0" />
            <Text style={styles.toggleChipText}>Offline</Text>
          </Pressable>

          <Pressable
            onPress={() =>
              updateSandboxGuest({
                previewBannerEnabled: !sandboxGuest.previewBannerEnabled,
              })
            }
            style={[
              styles.toggleChip,
              sandboxGuest.previewBannerEnabled && styles.toggleChipActive,
            ]}
          >
            <Megaphone size={12} color="#FAF6F0" />
            <Text style={styles.toggleChipText}>Banner</Text>
          </Pressable>

          <Pressable onPress={triggerSandboxConfetti} style={styles.confettiBtn}>
            <Sparkles size={12} color="#FAF6F0" />
            <Text style={styles.toggleChipText}>🎉</Text>
          </Pressable>
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: PALETTE.espresso,
    borderBottomWidth: 1,
    borderBottomColor: "#3D2F28",
    paddingHorizontal: 10,
    paddingBottom: 6,
    zIndex: 90,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: PALETTE.caramel,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  backText: {
    color: "#FAF6F0",
    fontSize: 12,
    fontWeight: "800",
  },
  scrollRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusPill: {
    backgroundColor: PALETTE.espressoSecondary,
    borderWidth: 1,
    borderColor: "#4A3A31",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    maxWidth: 190,
  },
  statusText: {
    color: PALETTE.caramelLight,
    fontSize: 11,
    fontWeight: "700",
  },
  rolePill: {
    backgroundColor: PALETTE.espressoSecondary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  rolePillActive: {
    backgroundColor: "#FAF6F0",
  },
  roleText: {
    color: "#D5C7BC",
    fontSize: 11,
    fontWeight: "700",
  },
  roleTextActive: {
    color: PALETTE.espresso,
  },
  modePill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  modePillSandbox: {
    backgroundColor: "rgba(45, 106, 79, 0.25)",
    borderColor: PALETTE.evergreenLight,
  },
  modePillLive: {
    backgroundColor: "rgba(184, 59, 59, 0.25)",
    borderColor: "#E06C6C",
  },
  modeText: {
    color: "#FAF6F0",
    fontSize: 11,
    fontWeight: "700",
  },
  toolsBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: PALETTE.espressoSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 6,
  },
  ctrlGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: PALETTE.espressoSecondary,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  stampChip: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  stampChipActive: {
    backgroundColor: PALETTE.caramel,
  },
  stampChipText: {
    color: "#FAF6F0",
    fontSize: 11,
    fontWeight: "700",
  },
  stepBtn: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: "#3D2F28",
    alignItems: "center",
    justifyContent: "center",
  },
  freeCountText: {
    color: "#FAF6F0",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 4,
  },
  toggleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: PALETTE.espressoSecondary,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  toggleChipActive: {
    backgroundColor: PALETTE.caramel,
  },
  toggleChipText: {
    color: "#FAF6F0",
    fontSize: 11,
    fontWeight: "700",
  },
  confettiBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: PALETTE.evergreen,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
});
