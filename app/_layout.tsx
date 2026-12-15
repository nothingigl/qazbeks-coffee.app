import "../global.css";
import React from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppSettingsProvider } from "@/contexts/AppSettingsContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { DevPreviewProvider } from "@/contexts/DevPreviewContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider, useTheme } from "@/contexts/ThemeContext";
import { DevPreviewBanner } from "@/components/DevPreviewBanner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { PwaUpdateBanner } from "@/components/PwaUpdateBanner";

function RootWrapper({ children }: { children: React.ReactNode }) {
  if (Platform.OS === "web") {
    return <View style={{ flex: 1 }}>{children}</View>;
  }
  const { GestureHandlerRootView } = require("react-native-gesture-handler");
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {children}
    </GestureHandlerRootView>
  );
}

/**
 * Full-viewport responsive shell:
 * Adapts seamlessly across phones, tablets, laptops, and desktop monitors
 * while individual screens apply responsive grids and readable max-widths.
 */
function ResponsiveShell({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.shell, { backgroundColor: colors.bg }]}>
      {Platform.OS === "web" ? <PwaUpdateBanner /> : null}
      <DevPreviewBanner />
      {children}
    </View>
  );
}

function RootNavigator() {
  const { isDark } = useTheme();
  return (
    <ResponsiveShell>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(guest)" />
        <Stack.Screen name="(barista)" />
        <Stack.Screen name="(owner)" />
        <Stack.Screen name="(developer)" />
      </Stack>
    </ResponsiveShell>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <RootWrapper>
        <SafeAreaProvider>
          <LanguageProvider>
            <AppSettingsProvider>
              <ThemeProvider>
                <AuthProvider>
                  <DevPreviewProvider>
                    <RootNavigator />
                  </DevPreviewProvider>
                </AuthProvider>
              </ThemeProvider>
            </AppSettingsProvider>
          </LanguageProvider>
        </SafeAreaProvider>
      </RootWrapper>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
});
