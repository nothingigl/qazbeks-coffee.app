import React from "react";
import { Tabs } from "expo-router";
import { ClipboardList, QrCode } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";

export default function BaristaTabsLayout() {
  const { colors } = useTheme();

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
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Сканер",
          tabBarIcon: ({ color, size }) => (
            <QrCode size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="shift"
        options={{
          title: "Смена",
          tabBarIcon: ({ color, size }) => (
            <ClipboardList size={size - 2} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
