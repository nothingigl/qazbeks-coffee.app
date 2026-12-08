import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  LogOut,
  Mail,
  Moon,
  Phone,
  ShieldCheck,
  Snowflake,
  User,
} from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { PALETTE } from "@/constants/theme";
import { InstallAppBlock } from "@/components/InstallAppBlock";
import { SocialLinksBlock } from "@/components/SocialLinksBlock";
import { BrandLogo } from "@/components/BrandLogo";

export default function GuestProfileScreen() {
  const { profile, signOut } = useAuth();
  const { colors, isDark, toggleDarkMode, newYearMode, toggleNewYearMode } =
    useTheme();
  const router = useRouter();

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <BrandLogo size={38} rounded />
          <Text style={[styles.title, { color: colors.text }]}>Профиль</Text>
        </View>

        {/* Personal info card (strictly visible only to owner of profile) */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.infoRow}>
            <User size={18} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>
                Имя
              </Text>
              <Text style={[styles.value, { color: colors.text }]}>
                {profile?.full_name || "Не указано"}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.infoRow}>
            <Phone size={18} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>
                Телефон (только для поддержки)
              </Text>
              <Text style={[styles.value, { color: colors.text }]}>
                {profile?.phone || "Не указан"}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.infoRow}>
            <Mail size={18} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>
                Google-аккаунт
              </Text>
              <Text style={[styles.value, { color: colors.text }]}>
                {profile?.email || "—"}
              </Text>
            </View>
          </View>

          <View style={styles.privacyBox}>
            <ShieldCheck size={16} color={PALETTE.evergreen} />
            <Text style={styles.privacyText}>
              Приватность защищена на уровне БД: бариста видит только ваше имя,
              номер карты и штампы — без телефона и почты.
            </Text>
          </View>
        </View>

        {/* Appearance toggles */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.toggleRow}>
            <View style={styles.toggleLeft}>
              <Moon size={18} color={colors.accent} />
              <View>
                <Text style={[styles.toggleTitle, { color: colors.text }]}>
                  Тёмная тема
                </Text>
                <Text style={[styles.toggleSub, { color: colors.textMuted }]}>
                  Палитра Deep Espresso #140F0D
                </Text>
              </View>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleDarkMode}
              trackColor={{ false: "#D8CBC0", true: PALETTE.caramel }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.toggleRow}>
            <View style={styles.toggleLeft}>
              <Snowflake size={18} color={colors.accent} />
              <View>
                <Text style={[styles.toggleTitle, { color: colors.text }]}>
                  Новогодний режим
                </Text>
                <Text style={[styles.toggleSub, { color: colors.textMuted }]}>
                  Гирлянда, отсчёт 2027 и снегопад
                </Text>
              </View>
            </View>
            <Switch
              value={newYearMode}
              onValueChange={toggleNewYearMode}
              trackColor={{ false: "#D8CBC0", true: PALETTE.caramel }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Browser-only Android APK & iPhone PWA install block */}
        <InstallAppBlock />

        {/* Instagram, 2GIS, WhatsApp */}
        <SocialLinksBlock variant="card" />

        <Pressable
          style={[
            styles.logoutBtn,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
          onPress={handleSignOut}
        >
          <LogOut size={18} color={PALETTE.danger} />
          <Text style={styles.logoutText}>Выйти из аккаунта</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
    gap: 16,
    maxWidth: 480,
    width: "100%",
    alignSelf: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 6,
  },
  label: {
    fontSize: 12,
  },
  value: {
    fontSize: 15,
    fontWeight: "600",
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  privacyBox: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "rgba(45, 106, 79, 0.12)",
    padding: 12,
    borderRadius: 14,
  },
  privacyText: {
    flex: 1,
    fontSize: 12,
    color: PALETTE.evergreen,
    lineHeight: 17,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  toggleLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  toggleTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  toggleSub: {
    fontSize: 12,
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 15,
  },
  logoutText: {
    color: PALETTE.danger,
    fontSize: 15,
    fontWeight: "700",
  },
});
