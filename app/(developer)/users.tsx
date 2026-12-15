import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Check,
  Coffee,
  CreditCard,
  Eye,
  Mail,
  Minus,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Shield,
  UserCheck,
  X,
} from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useDevPreview } from "@/contexts/DevPreviewContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useResponsive } from "@/hooks/useResponsive";
import { formatDateTimeAlmaty, PALETTE } from "@/constants/theme";
import {
  devUpdateGuestCard,
  devUpdateUserRole,
  fetchDevUsers,
} from "@/lib/api";
import { BrandLogo } from "@/components/BrandLogo";
import type { DevUserRecord, UserRole } from "@/types/database";

type RoleFilter = "all" | UserRole;

export default function DeveloperUsersScreen() {
  const { profile } = useAuth();
  const { enterPreview } = useDevPreview();
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const { isWide, contentMaxWidth, paddingX } = useResponsive();

  const [users, setUsers] = useState<DevUserRecord[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Card editor modal state
  const [cardTarget, setCardTarget] = useState<DevUserRecord | null>(null);
  const [stampsDraft, setStampsDraft] = useState(0);
  const [freeDraft, setFreeDraft] = useState(0);

  // Role picker modal state
  const [roleTarget, setRoleTarget] = useState<DevUserRecord | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchDevUsers({
        search,
        role: roleFilter,
        limit: 250,
      });
      setUsers(data);
    } catch (e: any) {
      setBanner({
        type: "err",
        text: e?.message ?? t("devUsers.errLoad"),
      });
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search, t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      load();
    }, 180);
    return () => clearTimeout(timer);
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const openCardEditor = (user: DevUserRecord) => {
    setCardTarget(user);
    setStampsDraft(user.stamps);
    setFreeDraft(user.free_cups);
  };

  const handleSaveCard = async () => {
    if (!cardTarget || busy) return;
    setBusy(true);
    setBanner(null);
    try {
      const updated = await devUpdateGuestCard(
        cardTarget.id,
        stampsDraft,
        freeDraft
      );
      setUsers((prev) =>
        prev.map((u) =>
          u.id === cardTarget.id
            ? {
                ...u,
                card_id: updated.id,
                card_code: updated.card_code,
                stamps: updated.stamps,
                free_cups: updated.free_cups,
              }
            : u
        )
      );
      setBanner({
        type: "ok",
        text: t("devUsers.okCardSaved", {
          name: cardTarget.full_name || cardTarget.email,
        }),
      });
      setCardTarget(null);
    } catch (e: any) {
      setBanner({
        type: "err",
        text: e?.message ?? t("devUsers.errCardSave"),
      });
    } finally {
      setBusy(false);
    }
  };

  const roleLabel = (role: UserRole): string => {
    if (role === "developer") return t("common.developer");
    if (role === "owner") return t("common.owner");
    if (role === "barista") return t("common.barista");
    return t("common.guest");
  };

  const handleChangeRole = async (
    nextRole: Exclude<UserRole, "developer">
  ) => {
    if (!roleTarget || busy) return;
    setBusy(true);
    setBanner(null);
    try {
      await devUpdateUserRole(roleTarget.id, nextRole);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === roleTarget.id ? { ...u, role: nextRole } : u
        )
      );
      setBanner({
        type: "ok",
        text: t("devUsers.okRoleChanged", {
          email: roleTarget.email,
          role: roleLabel(nextRole),
        }),
      });
      setRoleTarget(null);
    } catch (e: any) {
      setBanner({
        type: "err",
        text: e?.message ?? t("devUsers.errRoleSave"),
      });
    } finally {
      setBusy(false);
    }
  };

  const roleBadgeStyle = (role: UserRole) => {
    if (role === "developer") {
      return { bg: PALETTE.evergreenSoft, fg: PALETTE.evergreen };
    }
    if (role === "owner") {
      return { bg: PALETTE.espresso, fg: PALETTE.caramelLight };
    }
    if (role === "barista") {
      return { bg: "rgba(200, 125, 75, 0.18)", fg: PALETTE.caramel };
    }
    return { bg: colors.cardElevated, fg: colors.textSecondary };
  };

  const filterChips: { key: RoleFilter; label: string }[] = [
    { key: "all", label: t("common.all") },
    { key: "guest", label: t("common.guest") },
    { key: "barista", label: t("common.barista") },
    { key: "owner", label: t("common.owner") },
    { key: "developer", label: t("common.developer") },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.header,
          { maxWidth: contentMaxWidth, paddingHorizontal: paddingX },
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <BrandLogo size={36} rounded />
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("devUsers.title")}
            </Text>
            <Text style={[styles.sub, { color: colors.textMuted }]}>
              {t("devUsers.sub", { count: users.length })}
            </Text>
          </View>
        </View>

        {/* Search input */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Search size={16} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            value={search}
            onChangeText={setSearch}
            placeholder={t("devUsers.searchPh")}
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
          />
          {search.length > 0 ? (
            <Pressable onPress={() => setSearch("")} hitSlop={8}>
              <X size={16} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {/* Role filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {filterChips.map((chip) => {
            const active = roleFilter === chip.key;
            return (
              <Pressable
                key={chip.key}
                onPress={() => setRoleFilter(chip.key)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active
                      ? isDark
                        ? colors.accent
                        : PALETTE.espresso
                      : colors.card,
                    borderColor: active
                      ? isDark
                        ? colors.accent
                        : PALETTE.espresso
                      : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    {
                      color: active ? "#FAF6F0" : colors.textSecondary,
                    },
                  ]}
                >
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {banner ? (
        <View
          style={[
            styles.bannerBox,
            {
              maxWidth: contentMaxWidth - paddingX * 2,
              backgroundColor:
                banner.type === "ok" ? colors.evergreenSoft : colors.dangerSoft,
            },
          ]}
        >
          <Text
            style={{
              color:
                banner.type === "ok" ? colors.evergreen : colors.danger,
              fontSize: 13,
              fontWeight: "600",
            }}
          >
            {banner.text}
          </Text>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { maxWidth: contentMaxWidth, paddingHorizontal: paddingX },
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
          {users.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                {t("devUsers.empty")}
              </Text>
            </View>
          ) : (
            <View
              style={
                isWide
                  ? {
                      flexDirection: "row",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      gap: 14,
                    }
                  : { gap: 12 }
              }
            >
              {users.map((user) => {
                const badge = roleBadgeStyle(user.role);
                const isSelf = user.id === profile?.id;

                return (
                  <View
                    key={user.id}
                    style={[
                      styles.card,
                      isWide && { width: "48.8%" },
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.cardTop}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text
                          style={[styles.userName, { color: colors.text }]}
                          numberOfLines={1}
                        >
                          {user.full_name || t("common.notSpecified")}
                        </Text>
                        <Text
                          style={[styles.dateText, { color: colors.textMuted }]}
                        >
                          {formatDateTimeAlmaty(user.created_at)}
                        </Text>
                      </View>
                      <View style={styles.badgesCol}>
                        <View
                          style={[
                            styles.roleBadge,
                            { backgroundColor: badge.bg },
                          ]}
                        >
                          <Text
                            style={[styles.roleBadgeText, { color: badge.fg }]}
                          >
                            {roleLabel(user.role)}
                          </Text>
                        </View>
                        {user.onboarding_completed ? (
                          <View style={styles.onboardPill}>
                            <UserCheck size={11} color={PALETTE.evergreen} />
                          </View>
                        ) : null}
                      </View>
                    </View>

                    <View style={styles.contactBlock}>
                      <View style={styles.contactRow}>
                        <Mail size={13} color={colors.textMuted} />
                        <Text
                          style={[
                            styles.contactText,
                            { color: colors.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          {user.email}
                        </Text>
                      </View>
                      <View style={styles.contactRow}>
                        <Phone size={13} color={colors.textMuted} />
                        <Text
                          style={[
                            styles.contactText,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {user.phone || t("common.notSpecified")}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.cardSummaryBox,
                        {
                          backgroundColor: colors.cardElevated,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.cardSummaryTop}>
                        <Text
                          style={[styles.cardCodeText, { color: colors.text }]}
                        >
                          {user.card_code || "QC-—"}
                        </Text>
                        <Text
                          style={[
                            styles.cardMetrics,
                            { color: colors.accent },
                          ]}
                        >
                          {t("devUsers.stampsCount", { stamps: user.stamps })} ·{" "}
                          {t("devUsers.freeCount", { count: user.free_cups })}
                        </Text>
                      </View>
                      <Text
                        style={[styles.cardLifetime, { color: colors.textMuted }]}
                      >
                        {t("devUsers.lifetimeStats", {
                          stamps: user.total_stamps_earned,
                          free: user.total_free_redeemed,
                        })}
                      </Text>
                    </View>

                    <View style={styles.actionsRow}>
                      <Pressable
                        style={[
                          styles.actionBtn,
                          {
                            backgroundColor: colors.cardElevated,
                            borderColor: colors.border,
                          },
                        ]}
                        onPress={() => openCardEditor(user)}
                      >
                        <CreditCard size={14} color={colors.accent} />
                        <Text
                          style={[styles.actionBtnText, { color: colors.text }]}
                        >
                          {t("devUsers.editCardBtn")}
                        </Text>
                      </Pressable>

                      <Pressable
                        style={[
                          styles.actionBtn,
                          {
                            backgroundColor: colors.cardElevated,
                            borderColor: colors.border,
                            opacity: isSelf ? 0.45 : 1,
                          },
                        ]}
                        disabled={isSelf}
                        onPress={() => setRoleTarget(user)}
                      >
                        <Shield size={14} color={colors.text} />
                        <Text
                          style={[styles.actionBtnText, { color: colors.text }]}
                        >
                          {t("devUsers.roleBtn")}
                        </Text>
                      </Pressable>

                      <Pressable
                        style={[
                          styles.actionBtn,
                          {
                            backgroundColor: PALETTE.evergreenSoft,
                            borderColor: PALETTE.evergreen,
                          },
                        ]}
                        onPress={() =>
                          enterPreview("guest", {
                            sandbox: false,
                            targetUser: user,
                          })
                        }
                      >
                        <Eye size={14} color={PALETTE.evergreen} />
                        <Text
                          style={[
                            styles.actionBtnText,
                            { color: PALETTE.evergreen },
                          ]}
                        >
                          {t("devUsers.previewBtn")}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}

      {/* 5+1 Card Editor Modal */}
      <Modal
        visible={cardTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setCardTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t("devUsers.cardModalTitle")}
            </Text>
            <Text style={[styles.modalSub, { color: colors.textMuted }]}>
              {cardTarget?.full_name || cardTarget?.email} ·{" "}
              {cardTarget?.card_code || "QC-NEW"}
            </Text>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              {t("devUsers.stampsLabel", { stamps: stampsDraft })}
            </Text>

            <View style={styles.stampsPreviewRow}>
              {[1, 2, 3, 4, 5].map((idx) => {
                const filled = stampsDraft >= idx;
                return (
                  <Pressable
                    key={idx}
                    onPress={() => setStampsDraft(idx)}
                    style={[
                      styles.stampCircle,
                      filled
                        ? { backgroundColor: PALETTE.caramel }
                        : {
                            backgroundColor: colors.cardElevated,
                            borderColor: colors.border,
                            borderWidth: 1,
                          },
                    ]}
                  >
                    {filled ? (
                      <Coffee size={18} color="#FAF6F0" />
                    ) : (
                      <Text
                        style={{
                          color: colors.textMuted,
                          fontWeight: "700",
                          fontSize: 13,
                        }}
                      >
                        {idx}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.stampChipsRow}>
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setStampsDraft(n)}
                  style={[
                    styles.numChip,
                    {
                      backgroundColor:
                        stampsDraft === n
                          ? PALETTE.espresso
                          : colors.cardElevated,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: stampsDraft === n ? "#FAF6F0" : colors.text,
                      fontWeight: "700",
                      fontSize: 13,
                    }}
                  >
                    {n}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              {t("devUsers.freeLabel")}
            </Text>
            <View style={styles.stepperRow}>
              <Pressable
                style={[
                  styles.stepperBtn,
                  {
                    backgroundColor: colors.cardElevated,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => setFreeDraft((v) => Math.max(0, v - 1))}
              >
                <Minus size={16} color={colors.text} />
              </Pressable>
              <Text style={[styles.stepperValue, { color: colors.text }]}>
                🎁 {freeDraft}
              </Text>
              <Pressable
                style={[
                  styles.stepperBtn,
                  {
                    backgroundColor: colors.cardElevated,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => setFreeDraft((v) => v + 1)}
              >
                <Plus size={16} color={colors.text} />
              </Pressable>

              <Pressable
                style={[
                  styles.resetBtn,
                  {
                    backgroundColor: colors.dangerSoft,
                  },
                ]}
                onPress={() => {
                  setStampsDraft(0);
                  setFreeDraft(0);
                }}
              >
                <RotateCcw size={13} color={colors.danger} />
                <Text style={[styles.resetText, { color: colors.danger }]}>
                  {t("devUsers.resetCardBtn")}
                </Text>
              </Pressable>
            </View>

            <View style={styles.modalActions}>
              <Pressable
                style={[
                  styles.modalCancelBtn,
                  {
                    backgroundColor: colors.cardElevated,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => setCardTarget(null)}
              >
                <Text style={[styles.modalCancelText, { color: colors.text }]}>
                  {t("common.cancel")}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.modalSaveBtn, { backgroundColor: colors.accent }]}
                onPress={handleSaveCard}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator size="small" color="#FAF6F0" />
                ) : (
                  <Text style={styles.modalSaveText}>{t("common.save")}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Role Picker Modal */}
      <Modal
        visible={roleTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setRoleTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t("devUsers.roleModalTitle")}
            </Text>
            <Text style={[styles.modalSub, { color: colors.textMuted }]}>
              {roleTarget?.full_name || roleTarget?.email} ({roleTarget?.email})
            </Text>

            <View style={{ gap: 10, marginTop: 8 }}>
              {(["guest", "barista", "owner"] as const).map((r) => {
                const active = roleTarget?.role === r;
                return (
                  <Pressable
                    key={r}
                    disabled={busy}
                    onPress={() => handleChangeRole(r)}
                    style={[
                      styles.roleOption,
                      {
                        backgroundColor: active
                          ? colors.evergreenSoft
                          : colors.cardElevated,
                        borderColor: active ? colors.evergreen : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.roleOptionText,
                        { color: active ? colors.evergreen : colors.text },
                      ]}
                    >
                      {roleLabel(r)}
                    </Text>
                    {active ? <Check size={16} color={colors.evergreen} /> : null}
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              style={[
                styles.modalCancelBtn,
                {
                  marginTop: 14,
                  backgroundColor: colors.cardElevated,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => setRoleTarget(null)}
            >
              <Text style={[styles.modalCancelText, { color: colors.text }]}>
                {t("common.close")}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    paddingTop: 12,
    paddingBottom: 10,
    width: "100%",
    alignSelf: "center",
    gap: 10,
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
  },
  sub: {
    fontSize: 12,
    marginTop: 2,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
  },
  filterChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  filterText: {
    fontSize: 12,
    fontWeight: "700",
  },
  bannerBox: {
    width: "100%",
    alignSelf: "center",
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingBottom: 32,
    width: "100%",
    alignSelf: "center",
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "600",
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    gap: 10,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  userName: {
    fontSize: 16,
    fontWeight: "700",
  },
  dateText: {
    fontSize: 11,
    marginTop: 2,
  },
  badgesCol: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  roleBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  onboardPill: {
    backgroundColor: PALETTE.evergreenSoft,
    padding: 5,
    borderRadius: 8,
  },
  contactBlock: {
    gap: 4,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  contactText: {
    fontSize: 12,
    flex: 1,
  },
  cardSummaryBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    gap: 3,
  },
  cardSummaryTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardCodeText: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  cardMetrics: {
    fontSize: 12,
    fontWeight: "700",
  },
  cardLifetime: {
    fontSize: 11,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 11,
    paddingVertical: 9,
    paddingHorizontal: 6,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(20, 15, 13, 0.58)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  modalSub: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
  },
  stampsPreviewRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  stampCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  stampChipsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  numChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: "center",
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 18,
  },
  stepperBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperValue: {
    fontSize: 17,
    fontWeight: "800",
    minWidth: 46,
    textAlign: "center",
  },
  resetBtn: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 11,
  },
  resetText: {
    fontSize: 12,
    fontWeight: "700",
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 13,
    paddingVertical: 12,
    alignItems: "center",
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: "700",
  },
  modalSaveBtn: {
    flex: 1,
    borderRadius: 13,
    paddingVertical: 12,
    alignItems: "center",
  },
  modalSaveText: {
    color: "#FAF6F0",
    fontSize: 14,
    fontWeight: "700",
  },
  roleOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  roleOptionText: {
    fontSize: 15,
    fontWeight: "700",
  },
});
