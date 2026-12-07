import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Lock } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggleButton } from "@/components/ThemeToggleButton";

/**
 * One-time post-Google-OAuth onboarding:
 * Collects guest's Name and Phone (stored strictly for support; never shown to baristas).
 */
export default function OnboardingScreen() {
  const { profile, submitOnboarding } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "+7 ");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setError(null);
    const trimmedName = fullName.trim();
    const digits = phone.replace(/\D/g, "");

    if (trimmedName.length < 2) {
      setError("Введите ваше имя (минимум 2 символа)");
      return;
    }
    if (digits.length < 10) {
      setError("Введите корректный номер телефона");
      return;
    }

    setSaving(true);
    try {
      await submitOnboarding(trimmedName, phone.trim());
      router.replace("/(guest)");
    } catch (e: any) {
      setError(e?.message ?? "Не удалось сохранить данные");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View style={styles.topBar}>
        <View style={{ width: 36 }} />
        <ThemeToggleButton />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <BrandLogo size={56} rounded />
            <Text style={[styles.title, { color: colors.text }]}>
              Добро пожаловать!
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Заполните один раз — и ваша карта «5+1» готова к работе
            </Text>
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.label, { color: colors.text }]}>Ваше имя</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.bg,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Например, Айдос"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="words"
            />

            <Text style={[styles.label, { color: colors.text, marginTop: 16 }]}>
              Номер телефона
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.bg,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              value={phone}
              onChangeText={setPhone}
              placeholder="+7 701 000 00 00"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
            />

            <View
              style={[
                styles.privacyBanner,
                { backgroundColor: colors.evergreenSoft },
              ]}
            >
              <Lock size={15} color={colors.evergreen} />
              <Text style={[styles.privacyNote, { color: colors.evergreen }]}>
                Номер телефона нужен только для службы поддержки при технических
                сбоях и никогда не показывается бариста или другим гостям.
              </Text>
            </View>

            {error ? (
              <Text style={[styles.error, { color: colors.danger }]}>
                {error}
              </Text>
            ) : null}

            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: colors.accent },
                pressed && { opacity: 0.9 },
              ]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#FAF6F0" />
              ) : (
                <Text style={styles.submitText}>Открыть карту 5+1</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    marginTop: 14,
    fontSize: 24,
    fontWeight: "800",
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  card: {
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
  },
  privacyBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 16,
    padding: 12,
    borderRadius: 14,
  },
  privacyNote: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  error: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: "500",
  },
  submitBtn: {
    marginTop: 20,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
  },
  submitText: {
    color: "#FAF6F0",
    fontSize: 16,
    fontWeight: "700",
  },
});
