import React from "react";
import { Tabs } from "expo-router";
import { ClipboardList, QrCode } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useResponsive } from "@/hooks/useResponsive";

export default function BaristaTabsLayout() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { isWide, isDesktop } = useResponsive();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: {
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.tabBarBorder,
          borderTopWidth: 1,
          height: isWide ? 68 : 64,
          paddingBottom: 8,
          paddingTop: 6,
          paddingHorizontal: isDesktop ? 260 : isWide ? 100 : 0,
        },
        tabBarLabelStyle: {
          fontSize: isWide ? 12 : 11,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("tabs.barista.scanner"),
          tabBarIcon: ({ color, size }) => (
            <QrCode size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="shift"
        options={{
          title: t("tabs.barista.shift"),
          tabBarIcon: ({ color, size }) => (
            <ClipboardList size={size - 2} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
