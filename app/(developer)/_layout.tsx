import React from "react";
import { Tabs } from "expo-router";
import { Eye, LayoutDashboard, Sliders, Users } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useResponsive } from "@/hooks/useResponsive";

export default function DeveloperTabsLayout() {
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
          paddingHorizontal: isDesktop ? 160 : isWide ? 60 : 0,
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
          title: t("tabs.dev.overview"),
          tabBarIcon: ({ color, size }) => (
            <LayoutDashboard size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="users"
        options={{
          title: t("tabs.dev.users"),
          tabBarIcon: ({ color, size }) => (
            <Users size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="content"
        options={{
          title: t("tabs.dev.content"),
          tabBarIcon: ({ color, size }) => (
            <Sliders size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="preview"
        options={{
          title: t("tabs.dev.preview"),
          tabBarIcon: ({ color, size }) => (
            <Eye size={size - 2} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
