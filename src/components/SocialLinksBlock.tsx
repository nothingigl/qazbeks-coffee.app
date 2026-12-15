import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Instagram, MapPin, MessageCircle } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import {
  INSTAGRAM_URL,
  TWOGIS_URL,
  WHATSAPP_URL,
  openExternalUrl,
} from "@/constants/links";

interface SocialLinksBlockProps {
  variant?: "card" | "compact";
}

export function SocialLinksBlock({ variant = "card" }: SocialLinksBlockProps) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { settings } = useAppSettings();

  const socialItems = [
    {
      key: "instagram",
      label: "Instagram",
      url: settings.instagram_url || INSTAGRAM_URL,
      icon: Instagram,
    },
    {
      key: "2gis",
      label: t("social.2gis"),
      url: settings.twogis_url || TWOGIS_URL,
      icon: MapPin,
    },
    {
      key: "whatsapp",
      label: "WhatsApp",
      url: settings.whatsapp_url || WHATSAPP_URL,
      icon: MessageCircle,
    },
  ] as const;

  if (variant === "compact") {
    return (
      <View style={styles.compactRow}>
        {socialItems.map(({ key, label, url, icon: Icon }) => (
          <Pressable
            key={key}
            onPress={() => openExternalUrl(url)}
            style={({ pressed }) => [
              styles.compactPill,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Icon size={14} color={colors.accent} />
            <Text style={[styles.compactText, { color: colors.textSecondary }]}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.cardTitle, { color: colors.text }]}>
        {t("social.title")}
      </Text>
      <Text style={[styles.cardSub, { color: colors.textMuted }]}>
        {t("social.sub")}
      </Text>

      <View style={styles.grid}>
        {socialItems.map(({ key, label, url, icon: Icon }) => (
          <Pressable
            key={key}
            onPress={() => openExternalUrl(url)}
            style={({ pressed }) => [
              styles.tile,
              {
                backgroundColor: colors.cardElevated,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Icon size={20} color={colors.accent} />
            <Text style={[styles.tileText, { color: colors.text }]}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  compactRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  compactPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  compactText: {
    fontSize: 12,
    fontWeight: "600",
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  cardSub: {
    fontSize: 12,
    marginTop: 2,
    marginBottom: 14,
  },
  grid: {
    flexDirection: "row",
    gap: 10,
  },
  tile: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  tileText: {
    fontSize: 12,
    fontWeight: "700",
  },
});
