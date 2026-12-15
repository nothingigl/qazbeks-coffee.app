import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Eye,
  EyeOff,
  Link,
  Megaphone,
  Minus,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react-native";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useResponsive } from "@/hooks/useResponsive";
import { formatKzt, PALETTE } from "@/constants/theme";
import {
  addBaristaProfile,
  createDrink,
  deleteDrink,
  fetchAllDrinks,
  fetchBaristaProfiles,
  removeBaristaProfile,
  updateDrink,
} from "@/lib/api";
import { BrandLogo } from "@/components/BrandLogo";
import type {
  BaristaProfile,
  Drink,
  ForceNewYearMode,
} from "@/types/database";

type ContentTab = "menu" | "settings";

const DEFAULT_CATEGORIES = [
  "Горячий кофе",
  "Альтернатива",
  "Горячие напитки",
  "Салқын сусындар",
  "Лимонадттар",
  "Сүтті коктейльдер",
  "Смузи",
  "Чай",
];

export default function DeveloperContentScreen() {
  const { settings, saveSettings } = useAppSettings();
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const { isWide, contentMaxWidth, paddingX } = useResponsive();

  const [activeTab, setActiveTab] = useState<ContentTab>("menu");
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [baristaProfiles, setBaristaProfiles] = useState<BaristaProfile[]>([]);
  const [showHidden, setShowHidden] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Drink Add/Edit Modal
  const [drinkModalOpen, setDrinkModalOpen] = useState(false);
  const [editingDrink, setEditingDrink] = useState<Drink | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [categoryDraft, setCategoryDraft] = useState("Горячий кофе");
  const [priceDraft, setPriceDraft] = useState("1290");
  const [sortOrderDraft, setSortOrderDraft] = useState("100");
  const [earnDraft, setEarnDraft] = useState(true);
  const [freeDraft, setFreeDraft] = useState(false);
  const [activeDraft, setActiveDraft] = useState(true);
  const [modalError, setModalError] = useState<string | null>(null);
  const [savingDrink, setSavingDrink] = useState(false);

  // Delete Drink Confirm Modal (safe on Web PWA without Alert.alert)
  const [deleteTarget, setDeleteTarget] = useState<Drink | null>(null);

  // Settings drafts
  const [bannerEnabled, setBannerEnabled] = useState(
    settings.guest_banner_enabled
  );
  const [bannerText, setBannerText] = useState(settings.guest_banner_text);
  const [dailyLimit, setDailyLimit] = useState(
    String(settings.daily_stamp_limit)
  );
  const [forceNY, setForceNY] = useState<ForceNewYearMode>(
    settings.force_new_year_mode
  );
  const [instagramUrl, setInstagramUrl] = useState(settings.instagram_url);
  const [twogisUrl, setTwogisUrl] = useState(settings.twogis_url);
  const [whatsappUrl, setWhatsappUrl] = useState(settings.whatsapp_url);
  const [savingSettings, setSavingSettings] = useState(false);

  // Shift barista names
  const [shiftNameInput, setShiftNameInput] = useState("");
  const [shiftBusy, setShiftBusy] = useState(false);

  useEffect(() => {
    setBannerEnabled(settings.guest_banner_enabled);
    setBannerText(settings.guest_banner_text);
    setDailyLimit(String(settings.daily_stamp_limit));
    setForceNY(settings.force_new_year_mode);
    setInstagramUrl(settings.instagram_url);
    setTwogisUrl(settings.twogis_url);
    setWhatsappUrl(settings.whatsapp_url);
  }, [settings]);

  const load = useCallback(async () => {
    try {
      const [drinksData, baristasData] = await Promise.all([
        fetchAllDrinks(),
        fetchBaristaProfiles(),
      ]);
      setDrinks(drinksData);
      setBaristaProfiles(baristasData);
    } catch (e: any) {
      setBanner({
        type: "err",
        text: e?.message ?? t("ownerMenu.errLoad"),
      });
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    for (const d of drinks) set.add(d.category);
    return Array.from(set);
  }, [drinks]);

  const menuSummary = useMemo(
    () => ({
      total: drinks.length,
      eligible: drinks.filter((d) => d.is_active && d.can_earn_stamp).length,
      free: drinks.filter((d) => d.is_active && d.can_redeem_free).length,
      hidden: drinks.filter((d) => !d.is_active).length,
    }),
    [drinks]
  );

  const visibleDrinks = useMemo(
    () => (showHidden ? drinks : drinks.filter((d) => d.is_active)),
    [drinks, showHidden]
  );

  const openAddDrinkModal = () => {
    setEditingDrink(null);
    setNameDraft("");
    setCategoryDraft("Горячий кофе");
    setPriceDraft("1290");
    setSortOrderDraft(String((drinks[drinks.length - 1]?.sort_order ?? 90) + 1));
    setEarnDraft(true);
    setFreeDraft(false);
    setActiveDraft(true);
    setModalError(null);
    setDrinkModalOpen(true);
  };

  const openEditDrinkModal = (drink: Drink) => {
    setEditingDrink(drink);
    setNameDraft(drink.name);
    setCategoryDraft(drink.category);
    setPriceDraft(String(drink.price_kzt));
    setSortOrderDraft(String(drink.sort_order));
    setEarnDraft(drink.can_earn_stamp);
    setFreeDraft(drink.can_redeem_free);
    setActiveDraft(drink.is_active);
    setModalError(null);
    setDrinkModalOpen(true);
  };

  const handleSaveDrink = async () => {
    const cleanName = nameDraft.trim();
    const cleanCat = categoryDraft.trim() || "Горячий кофе";
    const parsedPrice = parseInt(priceDraft.replace(/\D/g, ""), 10);
    const parsedOrder = parseInt(sortOrderDraft.replace(/\D/g, ""), 10);

    if (cleanName.length < 2) {
      setModalError(t("devContent.errDrinkName"));
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setModalError(t("devContent.errDrinkPrice"));
      return;
    }

    setModalError(null);
    setSavingDrink(true);
    try {
      const sortOrder = Number.isNaN(parsedOrder) ? 100 : parsedOrder;
      if (editingDrink) {
        const updated = await updateDrink(
          editingDrink.id,
          {
            name: cleanName,
            category: cleanCat,
            price_kzt: parsedPrice,
            sort_order: sortOrder,
            can_earn_stamp: earnDraft,
            can_redeem_free: freeDraft,
            is_active: activeDraft,
          },
          { forDevPanel: true }
        );
        setDrinks((prev) =>
          prev
            .map((d) => (d.id === editingDrink.id ? updated : d))
            .sort((a, b) => a.sort_order - b.sort_order)
        );
        setBanner({ type: "ok", text: t("devContent.okDrinkUpdated") });
      } else {
        const created = await createDrink({
          name: cleanName,
          category: cleanCat,
          price_kzt: parsedPrice,
          sort_order: sortOrder,
          can_earn_stamp: earnDraft,
          can_redeem_free: freeDraft,
          is_active: activeDraft,
        });
        setDrinks((prev) =>
          [...prev, created].sort((a, b) => a.sort_order - b.sort_order)
        );
        setBanner({ type: "ok", text: t("devContent.okDrinkCreated") });
      }
      setDrinkModalOpen(false);
    } catch (e: any) {
      setModalError(e?.message ?? t("ownerMenu.errUpdate"));
    } finally {
      setSavingDrink(false);
    }
  };

  const handleToggleDrinkField = async (
    drink: Drink,
    field: "can_earn_stamp" | "can_redeem_free" | "is_active",
    value: boolean
  ) => {
    setBanner(null);
    setBusyId(drink.id);
    try {
      const updated = await updateDrink(
        drink.id,
        { [field]: value },
        { forDevPanel: true }
      );
      setDrinks((prev) => prev.map((d) => (d.id === drink.id ? updated : d)));
    } catch (e: any) {
      setBanner({
        type: "err",
        text: e?.message ?? t("ownerMenu.errUpdate"),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setBanner(null);
    try {
      await deleteDrink(deleteTarget.id);
      setDrinks((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      setBanner({
        type: "ok",
        text: t("devContent.okDrinkDeleted", { name: deleteTarget.name }),
      });
      setDeleteTarget(null);
    } catch (e: any) {
      setBanner({
        type: "err",
        text: e?.message ?? t("ownerMenu.errUpdate"),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async () => {
    const parsedLimit = Math.max(
      1,
      Math.min(50, parseInt(dailyLimit.replace(/\D/g, ""), 10) || 3)
    );
    setDailyLimit(String(parsedLimit));
    setSavingSettings(true);
    setBanner(null);
    try {
      await saveSettings({
        guest_banner_enabled: bannerEnabled,
        guest_banner_text: bannerText.trim(),
        daily_stamp_limit: parsedLimit,
        force_new_year_mode: forceNY,
        instagram_url: instagramUrl.trim() || settings.instagram_url,
        twogis_url: twogisUrl.trim() || settings.twogis_url,
        whatsapp_url: whatsappUrl.trim() || settings.whatsapp_url,
      });
      setBanner({ type: "ok", text: t("devContent.okSettingsSaved") });
    } catch (e: any) {
      setBanner({
        type: "err",
        text: e?.message ?? t("devContent.errSettingsSave"),
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddShiftBarista = async () => {
    const name = shiftNameInput.trim();
    if (name.length < 2 || shiftBusy) return;
    setShiftBusy(true);
    setBanner(null);
    try {
      await addBaristaProfile(name, { forDevPanel: true });
      setShiftNameInput("");
      await load();
    } catch (e: any) {
      setBanner({
        type: "err",
        text: e?.message ?? t("ownerTeam.errAddName"),
      });
    } finally {
      setShiftBusy(false);
    }
  };

  const handleRemoveShiftBarista = async (id: string) => {
    if (shiftBusy) return;
    setShiftBusy(true);
    try {
      await removeBaristaProfile(id, { forDevPanel: true });
      await load();
    } finally {
      setShiftBusy(false);
    }
  };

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
              {t("devContent.title")}
            </Text>
            <Text style={[styles.sub, { color: colors.textMuted }]}>
              {t("devContent.sub")}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.segment,
            isWide && { maxWidth: 420 },
            { backgroundColor: colors.cardElevated, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => setActiveTab("menu")}
            style={[
              styles.segmentBtn,
              activeTab === "menu" && { backgroundColor: PALETTE.espresso },
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                {
                  color:
                    activeTab === "menu" ? "#FAF6F0" : colors.textSecondary,
                },
              ]}
            >
              {t("devContent.tabMenu")}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab("settings")}
            style={[
              styles.segmentBtn,
              activeTab === "settings" && { backgroundColor: PALETTE.espresso },
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                {
                  color:
                    activeTab === "settings" ? "#FAF6F0" : colors.textSecondary,
                },
              ]}
            >
              {t("devContent.tabSettings")}
            </Text>
          </Pressable>
        </View>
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
          {activeTab === "menu" ? (
            <>
              {/* Menu Toolbar */}
              <View
                style={[
                  styles.toolbarCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View style={styles.toolbarTop}>
                  <Text style={[styles.summaryText, { color: colors.text }]}>
                    {t("devContent.menuStats", {
                      total: menuSummary.total,
                      eligible: menuSummary.eligible,
                      free: menuSummary.free,
                      hidden: menuSummary.hidden,
                    })}
                  </Text>
                  <Pressable
                    style={[
                      styles.addDrinkBtn,
                      { backgroundColor: colors.accent },
                    ]}
                    onPress={openAddDrinkModal}
                  >
                    <Plus size={15} color="#FAF6F0" />
                    <Text style={styles.addDrinkText}>
                      {t("devContent.addDrinkBtn")}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.hiddenToggleRow}>
                  <Text
                    style={[
                      styles.hiddenToggleLabel,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {t("devContent.showHidden")}
                  </Text>
                  <Switch
                    value={showHidden}
                    onValueChange={setShowHidden}
                    trackColor={{ false: "#D8CBC0", true: PALETTE.caramel }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </View>

              {/* Drinks List */}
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
                {visibleDrinks.map((drink) => {
                  const isBusy = busyId === drink.id;
                  return (
                    <View
                      key={drink.id}
                      style={[
                        styles.card,
                        isWide && { width: "48.8%" },
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                          opacity: drink.is_active ? 1 : 0.72,
                        },
                      ]}
                    >
                      <View style={styles.drinkHeader}>
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <View style={styles.drinkTitleRow}>
                            <Text
                              style={[styles.drinkName, { color: colors.text }]}
                              numberOfLines={1}
                            >
                              {drink.name}
                            </Text>
                            {!drink.is_active ? (
                              <View
                                style={[
                                  styles.hiddenBadge,
                                  { backgroundColor: colors.dangerSoft },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.hiddenBadgeText,
                                    { color: colors.danger },
                                  ]}
                                >
                                  {t("devContent.hiddenBadge")}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                          <Text
                            style={[
                              styles.drinkMeta,
                              { color: colors.textMuted },
                            ]}
                          >
                            {drink.category} · #{drink.sort_order}
                          </Text>
                        </View>
                        <Text
                          style={[styles.drinkPrice, { color: colors.text }]}
                        >
                          {formatKzt(drink.price_kzt)}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.divider,
                          { backgroundColor: colors.border },
                        ]}
                      />

                      <View style={styles.togglesRow}>
                        <View style={styles.toggleItem}>
                          <Text
                            style={[
                              styles.toggleLabel,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {t("ownerMenu.stampLabel")}
                          </Text>
                          <Switch
                            value={drink.can_earn_stamp}
                            disabled={isBusy}
                            onValueChange={(v) =>
                              handleToggleDrinkField(
                                drink,
                                "can_earn_stamp",
                                v
                              )
                            }
                            trackColor={{
                              false: "#D8CBC0",
                              true: PALETTE.caramel,
                            }}
                            thumbColor="#FFFFFF"
                          />
                        </View>

                        <View style={styles.toggleItem}>
                          <Text
                            style={[
                              styles.toggleLabel,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {t("ownerMenu.freeLabel")}
                          </Text>
                          <Switch
                            value={drink.can_redeem_free}
                            disabled={isBusy}
                            onValueChange={(v) =>
                              handleToggleDrinkField(
                                drink,
                                "can_redeem_free",
                                v
                              )
                            }
                            trackColor={{
                              false: "#D8CBC0",
                              true: PALETTE.evergreen,
                            }}
                            thumbColor="#FFFFFF"
                          />
                        </View>
                      </View>

                      <View style={styles.drinkActionsRow}>
                        <Pressable
                          style={[
                            styles.drinkActionBtn,
                            {
                              backgroundColor: colors.cardElevated,
                              borderColor: colors.border,
                            },
                          ]}
                          onPress={() => openEditDrinkModal(drink)}
                        >
                          <Pencil size={13} color={colors.accent} />
                          <Text
                            style={[
                              styles.drinkActionText,
                              { color: colors.text },
                            ]}
                          >
                            {t("devContent.editBtn")}
                          </Text>
                        </Pressable>

                        <Pressable
                          style={[
                            styles.drinkActionBtn,
                            {
                              backgroundColor: colors.cardElevated,
                              borderColor: colors.border,
                            },
                          ]}
                          disabled={isBusy}
                          onPress={() =>
                            handleToggleDrinkField(
                              drink,
                              "is_active",
                              !drink.is_active
                            )
                          }
                        >
                          {drink.is_active ? (
                            <EyeOff size={13} color={colors.textSecondary} />
                          ) : (
                            <Eye size={13} color={PALETTE.evergreen} />
                          )}
                          <Text
                            style={[
                              styles.drinkActionText,
                              {
                                color: drink.is_active
                                  ? colors.textSecondary
                                  : PALETTE.evergreen,
                              },
                            ]}
                          >
                            {drink.is_active
                              ? t("devContent.hideBtn")
                              : t("devContent.restoreBtn")}
                          </Text>
                        </Pressable>

                        <Pressable
                          style={[
                            styles.drinkDeleteBtn,
                            { backgroundColor: colors.dangerSoft },
                          ]}
                          disabled={isBusy}
                          onPress={() => setDeleteTarget(drink)}
                        >
                          <Trash2 size={14} color={colors.danger} />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            </>
          ) : (
            <View
              style={
                isWide
                  ? {
                      flexDirection: "row",
                      alignItems: "flex-start",
                      gap: 16,
                    }
                  : { gap: 14 }
              }
            >
              {/* Left column: Banner + Rules + Links */}
              <View style={[isWide ? { flex: 1.2 } : undefined, { gap: 14 }]}>
                {/* Guest Banner */}
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.sectionHeader}>
                    <Megaphone size={17} color={colors.accent} />
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                      {t("devContent.bannerTitle")}
                    </Text>
                  </View>

                  <View style={styles.switchRow}>
                    <Text
                      style={[
                        styles.switchLabel,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {t("devContent.bannerEnable")}
                    </Text>
                    <Switch
                      value={bannerEnabled}
                      onValueChange={setBannerEnabled}
                      trackColor={{ false: "#D8CBC0", true: PALETTE.caramel }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  <TextInput
                    style={[
                      styles.input,
                      styles.multilineInput,
                      {
                        backgroundColor: colors.bg,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                    value={bannerText}
                    onChangeText={setBannerText}
                    placeholder={t("devContent.bannerPh")}
                    placeholderTextColor={colors.textMuted}
                    multiline
                  />
                </View>

                {/* Rules & Seasonal Mode */}
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    {t("devContent.rulesTitle")}
                  </Text>

                  <View style={styles.switchRow}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text
                        style={[styles.switchLabel, { color: colors.text }]}
                      >
                        {t("devContent.dailyLimitLabel")}
                      </Text>
                      <Text
                        style={[
                          styles.hintText,
                          { color: colors.textMuted },
                        ]}
                      >
                        {t("devContent.dailyLimitHint")}
                      </Text>
                    </View>
                    <View style={styles.limitRow}>
                      <Pressable
                        style={[
                          styles.stepBtn,
                          {
                            backgroundColor: colors.cardElevated,
                            borderColor: colors.border,
                          },
                        ]}
                        onPress={() =>
                          setDailyLimit((v) =>
                            String(Math.max(1, (parseInt(v, 10) || 3) - 1))
                          )
                        }
                      >
                        <Minus size={14} color={colors.text} />
                      </Pressable>
                      <TextInput
                        style={[
                          styles.limitInput,
                          {
                            backgroundColor: colors.bg,
                            borderColor: colors.border,
                            color: colors.text,
                          },
                        ]}
                        value={dailyLimit}
                        onChangeText={(txt) =>
                          setDailyLimit(txt.replace(/[^0-9]/g, ""))
                        }
                        keyboardType="number-pad"
                        maxLength={2}
                      />
                      <Pressable
                        style={[
                          styles.stepBtn,
                          {
                            backgroundColor: colors.cardElevated,
                            borderColor: colors.border,
                          },
                        ]}
                        onPress={() =>
                          setDailyLimit((v) =>
                            String(Math.min(50, (parseInt(v, 10) || 3) + 1))
                          )
                        }
                      >
                        <Plus size={14} color={colors.text} />
                      </Pressable>
                    </View>
                  </View>

                  <View
                    style={[styles.divider, { backgroundColor: colors.border }]}
                  />

                  <Text style={[styles.switchLabel, { color: colors.text }]}>
                    {t("devContent.nyForceLabel")}
                  </Text>
                  <View style={styles.nyRow}>
                    {(["auto", "on", "off"] as const).map((modeKey) => {
                      const active = forceNY === modeKey;
                      return (
                        <Pressable
                          key={modeKey}
                          onPress={() => setForceNY(modeKey)}
                          style={[
                            styles.nyBtn,
                            {
                              backgroundColor: active
                                ? isDark
                                  ? colors.accent
                                  : PALETTE.espresso
                                : colors.cardElevated,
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
                              styles.nyBtnText,
                              {
                                color: active
                                  ? "#FAF6F0"
                                  : colors.textSecondary,
                              },
                            ]}
                          >
                            {modeKey === "on"
                              ? t("devContent.ny_on")
                              : modeKey === "off"
                              ? t("devContent.ny_off")
                              : t("devContent.ny_auto")}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Cafe Social & Support Links */}
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.sectionHeader}>
                    <Link size={17} color={colors.accent} />
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                      {t("devContent.linksTitle")}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Instagram URL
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
                    value={instagramUrl}
                    onChangeText={setInstagramUrl}
                    autoCapitalize="none"
                  />

                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: colors.textSecondary, marginTop: 8 },
                    ]}
                  >
                    2GIS URL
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
                    value={twogisUrl}
                    onChangeText={setTwogisUrl}
                    autoCapitalize="none"
                  />

                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: colors.textSecondary, marginTop: 8 },
                    ]}
                  >
                    WhatsApp URL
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
                    value={whatsappUrl}
                    onChangeText={setWhatsappUrl}
                    autoCapitalize="none"
                  />

                  <Pressable
                    style={[
                      styles.saveSettingsBtn,
                      { backgroundColor: PALETTE.evergreen },
                    ]}
                    onPress={handleSaveSettings}
                    disabled={savingSettings}
                  >
                    {savingSettings ? (
                      <ActivityIndicator size="small" color="#FAF6F0" />
                    ) : (
                      <Text style={styles.saveSettingsText}>
                        {t("devContent.saveSettingsBtn")}
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>

              {/* Right column: Shift Barista Display Names */}
              <View style={[isWide ? { flex: 0.8 } : undefined, { gap: 14 }]}>
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    {t("ownerTeam.shiftNamesTitle")}
                  </Text>
                  <Text style={[styles.hintText, { color: colors.textMuted }]}>
                    {t("ownerTeam.shiftNamesHint")}
                  </Text>

                  <View style={styles.inputRow}>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          flex: 1,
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
                      onPress={handleAddShiftBarista}
                      disabled={shiftBusy}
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
                          {
                            backgroundColor: colors.bg,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.chipText, { color: colors.text }]}>
                          {bp.display_name}
                        </Text>
                        <Pressable
                          onPress={() => handleRemoveShiftBarista(bp.id)}
                          hitSlop={6}
                        >
                          <Trash2 size={14} color={PALETTE.danger} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      )}

      {/* Add / Edit Drink Modal */}
      <Modal
        visible={drinkModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDrinkModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {editingDrink
                  ? t("devContent.editDrinkTitle")
                  : t("devContent.addDrinkTitle")}
              </Text>

              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.textSecondary, marginTop: 12 },
                ]}
              >
                {t("devContent.drinkNameLabel")}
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
                value={nameDraft}
                onChangeText={setNameDraft}
                placeholder={t("devContent.drinkNamePh")}
                placeholderTextColor={colors.textMuted}
              />

              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.textSecondary, marginTop: 10 },
                ]}
              >
                {t("devContent.drinkCategoryLabel")}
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
                value={categoryDraft}
                onChangeText={setCategoryDraft}
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.catChipsRow}
              >
                {categories.map((cat) => (
                  <Pressable
                    key={cat}
                    onPress={() => setCategoryDraft(cat)}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor:
                          categoryDraft === cat
                            ? PALETTE.espresso
                            : colors.cardElevated,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "600",
                        color:
                          categoryDraft === cat
                            ? "#FAF6F0"
                            : colors.textSecondary,
                      }}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <View style={styles.twoInputsRow}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.fieldLabel, { color: colors.textSecondary }]}
                  >
                    {t("devContent.drinkPriceLabel")}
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
                    value={priceDraft}
                    onChangeText={(txt) =>
                      setPriceDraft(txt.replace(/[^0-9]/g, ""))
                    }
                    keyboardType="number-pad"
                    maxLength={6}
                  />
                </View>
                <View style={{ width: 100 }}>
                  <Text
                    style={[styles.fieldLabel, { color: colors.textSecondary }]}
                  >
                    {t("devContent.drinkOrderLabel")}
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
                    value={sortOrderDraft}
                    onChangeText={(txt) =>
                      setSortOrderDraft(txt.replace(/[^0-9]/g, ""))
                    }
                    keyboardType="number-pad"
                    maxLength={4}
                  />
                </View>
              </View>

              <View style={[styles.switchRow, { marginTop: 12 }]}>
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  {t("ownerMenu.stampLabel")}
                </Text>
                <Switch
                  value={earnDraft}
                  onValueChange={setEarnDraft}
                  trackColor={{ false: "#D8CBC0", true: PALETTE.caramel }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  {t("ownerMenu.freeLabel")}
                </Text>
                <Switch
                  value={freeDraft}
                  onValueChange={setFreeDraft}
                  trackColor={{ false: "#D8CBC0", true: PALETTE.evergreen }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  {t("devContent.drinkActiveLabel")}
                </Text>
                <Switch
                  value={activeDraft}
                  onValueChange={setActiveDraft}
                  trackColor={{ false: "#D8CBC0", true: PALETTE.evergreen }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {modalError ? (
                <View
                  style={[
                    styles.modalErrorBox,
                    { backgroundColor: colors.dangerSoft },
                  ]}
                >
                  <Text style={{ color: colors.danger, fontSize: 12 }}>
                    {modalError}
                  </Text>
                </View>
              ) : null}

              <View style={[styles.modalActions, { marginTop: 14 }]}>
                <Pressable
                  style={[
                    styles.modalCancelBtn,
                    {
                      backgroundColor: colors.cardElevated,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => setDrinkModalOpen(false)}
                >
                  <Text
                    style={[styles.modalCancelText, { color: colors.text }]}
                  >
                    {t("common.cancel")}
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.modalSaveBtn,
                    { backgroundColor: colors.accent },
                  ]}
                  onPress={handleSaveDrink}
                  disabled={savingDrink}
                >
                  {savingDrink ? (
                    <ActivityIndicator size="small" color="#FAF6F0" />
                  ) : (
                    <Text style={styles.modalSaveText}>
                      {t("common.save")}
                    </Text>
                  )}
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Confirm Delete Drink Modal */}
      <Modal
        visible={deleteTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t("devContent.deleteModalTitle")}
            </Text>
            <Text
              style={[
                styles.deleteDesc,
                { color: colors.textSecondary, marginTop: 8 },
              ]}
            >
              {t("devContent.deleteModalDesc", {
                name: deleteTarget?.name ?? "",
              })}
            </Text>

            <View style={[styles.modalActions, { marginTop: 18 }]}>
              <Pressable
                style={[
                  styles.modalCancelBtn,
                  {
                    backgroundColor: colors.cardElevated,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => setDeleteTarget(null)}
              >
                <Text style={[styles.modalCancelText, { color: colors.text }]}>
                  {t("common.cancel")}
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalSaveBtn,
                  { backgroundColor: PALETTE.danger },
                ]}
                onPress={handleConfirmDelete}
                disabled={busyId === deleteTarget?.id}
              >
                <Text style={styles.modalSaveText}>{t("common.delete")}</Text>
              </Pressable>
            </View>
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
  segment: {
    flexDirection: "row",
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: "center",
  },
  segmentText: {
    fontSize: 13,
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
    gap: 12,
  },
  toolbarCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  toolbarTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  summaryText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
  },
  addDrinkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 11,
  },
  addDrinkText: {
    color: "#FAF6F0",
    fontSize: 12,
    fontWeight: "700",
  },
  hiddenToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  hiddenToggleLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    gap: 8,
  },
  drinkHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  drinkTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  drinkName: {
    fontSize: 15,
    fontWeight: "700",
    flexShrink: 1,
  },
  hiddenBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  hiddenBadgeText: {
    fontSize: 10,
    fontWeight: "700",
  },
  drinkMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  drinkPrice: {
    fontSize: 15,
    fontWeight: "800",
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  togglesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  toggleItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  drinkActionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  drinkActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
  },
  drinkActionText: {
    fontSize: 12,
    fontWeight: "700",
  },
  drinkDeleteBtn: {
    width: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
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
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  hintText: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  multilineInput: {
    minHeight: 68,
    textAlignVertical: "top",
  },
  limitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  limitInput: {
    width: 48,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 6,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "800",
  },
  nyRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  nyBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: "center",
  },
  nyBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
  },
  saveSettingsBtn: {
    marginTop: 10,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
  },
  saveSettingsText: {
    color: "#FAF6F0",
    fontSize: 14,
    fontWeight: "700",
  },
  inputRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  iconAddBtn: {
    backgroundColor: PALETTE.espresso,
    borderRadius: 12,
    width: 44,
    alignItems: "center",
    justifyContent: "center",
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(20, 15, 13, 0.58)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 440,
    maxHeight: "88%",
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  catChipsRow: {
    flexDirection: "row",
    gap: 6,
    paddingVertical: 8,
  },
  catChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  twoInputsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  modalErrorBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
  },
  deleteDesc: {
    fontSize: 13,
    lineHeight: 19,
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
});
