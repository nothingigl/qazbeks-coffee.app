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
import { PALETTE } from "@/constants/theme";
import { QLogo } from "@/components/QLogo";

/**
 * One-time post-Google-OAuth onboarding:
 * Collects guest's Name and Phone (stored strictly for support; never shown to baristas).
 */
export default function OnboardingScreen() {
  const { profile, submitOnboarding } = useAuth();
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
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <QLogo size={48} color={PALETTE.espresso} accentColor={PALETTE.oatCream} />
            <Text style={styles.title}>Добро пожаловать!</Text>
            <Text style={styles.subtitle}>
              Заполните один раз — и ваша карта «5+1» готова к работе
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Ваше имя</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Например, Айдос"
              placeholderTextColor={PALETTE.espressoSubtle}
              autoCapitalize="words"
            />

            <Text style={[styles.label, { marginTop: 16 }]}>Номер телефона</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="+7 701 000 00 00"
              placeholderTextColor={PALETTE.espressoSubtle}
              keyboardType="phone-pad"
            />

            <View style={styles.privacyBanner}>
              <Lock size={15} color={PALETTE.evergreen} />
              <Text style={styles.privacyNote}>
                Номер телефона нужен только для службы поддержки при технических
                сбоях и никогда не показывается бариста или другим гостям.
              </Text>
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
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
    backgroundColor: PALETTE.oatCream,
  },
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "center",
    maxWidth: 460,
    width: "100%",
    alignSelf: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    marginTop: 14,
    fontSize: 24,
    fontWeight: "800",
    color: PALETTE.espresso,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: PALETTE.espressoMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: PALETTE.divider,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: PALETTE.espresso,
    marginBottom: 8,
  },
  input: {
    backgroundColor: PALETTE.oatCream,
    borderWidth: 1,
    borderColor: PALETTE.divider,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    color: PALETTE.espresso,
  },
  privacyBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 16,
    backgroundColor: PALETTE.evergreenSoft,
    padding: 12,
    borderRadius: 14,
  },
  privacyNote: {
    flex: 1,
    fontSize: 12,
    color: PALETTE.evergreen,
    lineHeight: 17,
  },
  error: {
    marginTop: 12,
    color: PALETTE.danger,
    fontSize: 13,
    fontWeight: "500",
  },
  submitBtn: {
    marginTop: 20,
    backgroundColor: PALETTE.caramel,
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
