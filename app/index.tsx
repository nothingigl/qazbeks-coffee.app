import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { useDevPreview } from "@/contexts/DevPreviewContext";
import { useTheme } from "@/contexts/ThemeContext";
import { BrandLogo } from "@/components/BrandLogo";

/**
 * Automatic role-based entry router:
 * - Unauthenticated -> /login
 * - First-time guest without onboarding -> /onboarding
 * - Role 'developer' -> /(developer) or active preview role
 * - Role 'owner' -> /(owner)
 * - Role 'barista' -> /(barista)
 * - Role 'guest' -> /(guest)
 */
export default function IndexGate() {
  const { session, profile, loading } = useAuth();
  const { previewRole } = useDevPreview();
  const { colors } = useTheme();

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <BrandLogo size={64} rounded />
        <ActivityIndicator
          size="small"
          color={colors.accent}
          style={{ marginTop: 20 }}
        />
      </View>
    );
  }

  if (!session || !profile) {
    return <Redirect href="/login" />;
  }

  if (!profile.onboarding_completed && profile.role === "guest") {
    return <Redirect href="/onboarding" />;
  }

  if (profile.role === "developer") {
    if (previewRole === "owner") return <Redirect href="/(owner)" />;
    if (previewRole === "barista") return <Redirect href="/(barista)" />;
    if (previewRole === "guest") return <Redirect href="/(guest)" />;
    return <Redirect href="/(developer)" />;
  }

  if (profile.role === "owner") {
    return <Redirect href="/(owner)" />;
  }

  if (profile.role === "barista") {
    return <Redirect href="/(barista)" />;
  }

  return <Redirect href="/(guest)" />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
