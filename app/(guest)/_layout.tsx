import React from "react";
import { Tabs } from "expo-router";
import { Coffee, CreditCard, History, User } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useResponsive } from "@/hooks/useResponsive";

export default function GuestTabsLayout() {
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
          title: t("tabs.guest.card"),
          tabBarIcon: ({ color, size }) => (
            <CreditCard size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="menu"
        options={{
          title: t("tabs.guest.menu"),
          tabBarIcon: ({ color, size }) => (
            <Coffee size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: t("tabs.guest.history"),
          tabBarIcon: ({ color, size }) => (
            <History size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("tabs.guest.profile"),
          tabBarIcon: ({ color, size }) => (
            <User size={size - 2} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
