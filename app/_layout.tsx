import "../global.css";
import React from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { Stack, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider, useTheme } from "@/contexts/ThemeContext";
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
 * Mobile-first web shell:
 * - On phones (< 520px): strict 100% width and 100dvh height with zero outer gaps
 * - On desktop/tablet: centered mobile column (430px, or up to 768px for Owner dashboard)
 */
function MobileFirstShell({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const segments = useSegments();
  const { width } = useWindowDimensions();

  if (Platform.OS !== "web") {
    return <View style={{ flex: 1, backgroundColor: colors.bg }}>{children}</View>;
  }

  const isOwnerRoute = segments[0] === "(owner)";
  const isWideScreen = width >= 520;
  const maxColWidth = isOwnerRoute ? 768 : 430;

  return (
    <View
      style={[
        styles.webOuter,
        {
          backgroundColor: isWideScreen ? colors.outerBg : colors.bg,
        },
      ]}
    >
      <View
        style={[
          styles.webShell,
          {
            backgroundColor: colors.bg,
            maxWidth: isWideScreen ? maxColWidth : "100%",
          },
          isWideScreen && {
            borderLeftWidth: 1,
            borderRightWidth: 1,
            borderColor: colors.border,
            shadowColor: "#140F0D",
            shadowOpacity: colors.isDark ? 0.45 : 0.14,
            shadowRadius: 32,
            shadowOffset: { width: 0, height: 10 },
          },
        ]}
      >
        <PwaUpdateBanner />
        {children}
      </View>
    </View>
  );
}

function RootNavigator() {
  const { isDark } = useTheme();
  return (
    <MobileFirstShell>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(guest)" />
        <Stack.Screen name="(barista)" />
        <Stack.Screen name="(owner)" />
      </Stack>
    </MobileFirstShell>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <RootWrapper>
        <SafeAreaProvider>
          <LanguageProvider>
            <ThemeProvider>
              <AuthProvider>
                <RootNavigator />
              </AuthProvider>
            </ThemeProvider>
          </LanguageProvider>
        </SafeAreaProvider>
      </RootWrapper>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  webOuter: {
    flex: 1,
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  webShell: {
    flex: 1,
    width: "100%",
    height: "100%",
    overflow: "hidden",
  },
});
