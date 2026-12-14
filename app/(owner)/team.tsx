import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LogOut, Plus, Shield, Trash2, UserPlus } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { PALETTE } from "@/constants/theme";
import {
  addBaristaProfile,
  fetchBaristaProfiles,
  listTeamMembers,
  removeBaristaProfile,
  setUserRoleByEmail,
} from "@/lib/api";
import { BrandLogo } from "@/components/BrandLogo";
import { useResponsive } from "@/hooks/useResponsive";
import type { BaristaProfile, TeamMember } from "@/types/database";

/**
 * Owner Team & Profile screen:
 * - Assign or revoke 'barista' role by Google email
 * - Manage shift barista display names
 * - Sign out
 */
export default function OwnerTeamScreen() {
  const { profile, signOut } = useAuth();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { isWide, paddingX } = useResponsive();
  const router = useRouter();

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [baristaProfiles, setBaristaProfiles] = useState<BaristaProfile[]>([]);
  const [emailInput, setEmailInput] = useState("");
  const [shiftNameInput, setShiftNameInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const load = useCallback(async () => {
    try {
      const [teamData, shiftData] = await Promise.all([
        listTeamMembers(),
        fetchBaristaProfiles(),
      ]);
      setMembers(teamData);
      setBaristaProfiles(shiftData);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleAssignBarista = async () => {
    const email = emailInput.trim().toLowerCase();
    if (!email.includes("@")) {
      setMessage({ type: "err", text: t("ownerTeam.errEmail") });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await setUserRoleByEmail(email, "barista");
      setEmailInput("");
      setMessage({
        type: "ok",
        text: t("ownerTeam.okAssign", { email }),
      });
      await load();
    } catch (e: any) {
      setMessage({
        type: "err",
        text: e?.message ?? t("ownerTeam.errAssign"),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeBarista = async (email: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await setUserRoleByEmail(email, "guest");
      setMessage({
        type: "ok",
        text: t("ownerTeam.okRevoke", { email }),
      });
      await load();
    } catch (e: any) {
      setMessage({
        type: "err",
        text: e?.message ?? t("ownerTeam.errRevoke"),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAddShiftProfile = async () => {
    const name = shiftNameInput.trim();
    if (name.length < 2) return;
    setBusy(true);
    setMessage(null);
    try {
      await addBaristaProfile(name);
      setShiftNameInput("");
      await load();
    } catch (e: any) {
      setMessage({
        type: "err",
        text: e?.message ?? t("ownerTeam.errAddName"),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveShiftProfile = async (id: string) => {
    setBusy(true);
    try {
      await removeBaristaProfile(id);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
  };

  const assignAndAccess = (
    <View style={isWide ? { flex: 1, gap: 14 } : { gap: 14 }}>
      {/* Assign barista by email */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.sectionHeader}>
          <UserPlus size={18} color={colors.accent} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t("ownerTeam.assignTitle")}
          </Text>
        </View>
        <Text style={[styles.hint, { color: colors.textMuted }]}>
          {t("ownerTeam.assignHint")}
        </Text>
        <View style={styles.inputRow}>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.bg,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            value={emailInput}
            onChangeText={setEmailInput}
            placeholder="barista@gmail.com"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Pressable
            style={styles.addBtn}
            onPress={handleAssignBarista}
            disabled={busy}
          >
            <Text style={styles.addBtnText}>{t("ownerTeam.assignBtn")}</Text>
          </Pressable>
        </View>
      </View>

      {/* Current team members */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.sectionHeader}>
          <Shield size={18} color={colors.accent} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t("ownerTeam.accessTitle")}
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.accent} />
        ) : (
          members.map((m, idx) => (
            <View
              key={m.id}
              style={[
                styles.memberRow,
                idx > 0 && {
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.memberName, { color: colors.text }]}>
                  {m.full_name || m.email}
                </Text>
                <Text style={[styles.memberEmail, { color: colors.textMuted }]}>
                  {m.email}
                </Text>
              </View>

              {m.role === "owner" ? (
                <View style={styles.ownerBadge}>
                  <Text style={styles.ownerBadgeText}>{t("common.owner")}</Text>
                </View>
              ) : (
                <Pressable
                  style={styles.revokeBtn}
                  onPress={() => handleRevokeBarista(m.email)}
                  disabled={busy}
                >
                  <Text style={styles.revokeText}>
                    {t("ownerTeam.revokeBtn")}
                  </Text>
                </Pressable>
              )}
            </View>
          ))
        )}
      </View>
    </View>
  );

  const shiftAndSignOut = (
    <View style={isWide ? { flex: 1, gap: 14 } : { gap: 14 }}>
      {/* Shift barista quick-select names for POS */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t("ownerTeam.shiftNamesTitle")}
        </Text>
        <Text style={[styles.hint, { color: colors.textMuted }]}>
          {t("ownerTeam.shiftNamesHint")}
        </Text>

        <View style={styles.inputRow}>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.bg,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            value={shiftNameInput}
            onChangeText={setShiftNameInput}
            placeholder={t("ownerTeam.shiftNamePh")}
            placeholderTextColor={colors.textMuted}
          />
          <Pressable
            style={styles.iconAddBtn}
            onPress={handleAddShiftProfile}
            disabled={busy}
          >
            <Plus size={18} color="#FAF6F0" />
          </Pressable>
        </View>

        <View style={styles.chipsWrap}>
          {baristaProfiles.map((bp) => (
            <View
              key={bp.id}
              style={[
                styles.chip,
                { backgroundColor: colors.bg, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.chipText, { color: colors.text }]}>
                {bp.display_name}
              </Text>
              <Pressable
                onPress={() => handleRemoveShiftProfile(bp.id)}
                hitSlop={6}
              >
                <Trash2 size={14} color={PALETTE.danger} />
              </Pressable>
            </View>
          ))}
        </View>
      </View>

      <Pressable
        style={[
          styles.logoutBtn,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
        onPress={handleSignOut}
      >
        <LogOut size={18} color={PALETTE.danger} />
        <Text style={styles.logoutText}>{t("common.signOutFull")}</Text>
      </Pressable>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { maxWidth: isWide ? 980 : 540, paddingHorizontal: paddingX },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent}
          />
        }
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <BrandLogo size={36} rounded />
          <View>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("ownerTeam.title")}
            </Text>
            <Text style={[styles.sub, { color: colors.textMuted, marginTop: 2 }]}>
              {t("ownerTeam.ownerPrefix", { email: profile?.email ?? "" })}
            </Text>
          </View>
        </View>

        {message ? (
          <View
            style={[
              styles.msgBox,
              {
                backgroundColor:
                  message.type === "ok"
                    ? PALETTE.evergreenSoft
                    : PALETTE.dangerSoft,
              },
            ]}
          >
            <Text
              style={{
                color:
                  message.type === "ok" ? PALETTE.evergreen : PALETTE.danger,
                fontSize: 13,
                fontWeight: "600",
              }}
            >
              {message.text}
            </Text>
          </View>
        ) : null}

        {isWide ? (
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 16 }}>
            {assignAndAccess}
            {shiftAndSignOut}
          </View>
        ) : (
          <>
            {assignAndAccess}
            {shiftAndSignOut}
          </>
        )}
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
    gap: 14,
    maxWidth: 520,
    width: "100%",
    alignSelf: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
  },
  sub: {
    fontSize: 13,
    marginTop: -8,
  },
  msgBox: {
    borderRadius: 14,
    padding: 12,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  hint: {
    fontSize: 12,
    lineHeight: 17,
  },
  inputRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
  },
  addBtn: {
    backgroundColor: PALETTE.caramel,
    borderRadius: 12,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: {
    color: "#FAF6F0",
    fontSize: 13,
    fontWeight: "700",
  },
  iconAddBtn: {
    backgroundColor: PALETTE.espresso,
    borderRadius: 12,
    width: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  memberName: {
    fontSize: 14,
    fontWeight: "700",
  },
  memberEmail: {
    fontSize: 12,
    marginTop: 2,
  },
  ownerBadge: {
    backgroundColor: PALETTE.espresso,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  ownerBadgeText: {
    color: PALETTE.caramelLight,
    fontSize: 11,
    fontWeight: "700",
  },
  revokeBtn: {
    backgroundColor: PALETTE.dangerSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  revokeText: {
    color: PALETTE.danger,
    fontSize: 12,
    fontWeight: "700",
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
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
