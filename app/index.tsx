import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { QLogo } from "@/components/QLogo";

/**
 * Automatic role-based entry router:
 * - Unauthenticated -> /login
 * - First-time guest without onboarding -> /onboarding
 * - Role 'owner' -> /(owner)
 * - Role 'barista' -> /(barista)
 * - Role 'guest' -> /(guest)
 */
export default function IndexGate() {
  const { session, profile, loading } = useAuth();
  const { colors } = useTheme();

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <QLogo size={56} color={colors.text} accentColor={colors.bg} />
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
