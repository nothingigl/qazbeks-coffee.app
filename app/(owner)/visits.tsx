import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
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
  Calendar,
  Clock,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { PALETTE } from "@/constants/theme";
import {
  createCafeEvent,
  deleteCafeEvent,
  fetchCafeEvents,
  fetchOwnerPlannedVisits,
  updateCafeEvent,
} from "@/lib/api";
import {
  EVENT_BADGES,
  EVENT_TIME_PRESETS,
  formatDateRu,
  formatShortDateRu,
  getEventBadgeStyle,
  getTodayDateStr,
  getUpcomingDays,
  isValidTimeHHmm,
  isValidYmd,
  pluralizeGuests,
  VISIT_FORMAT_LABELS,
} from "@/lib/calendar";
import {
  triggerHapticImpact,
  triggerHapticNotification,
  triggerHapticSelection,
} from "@/lib/haptics";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggleButton } from "@/components/ThemeToggleButton";
import type {
  CafeEvent,
  CafeEventBadge,
  OwnerPlannedVisit,
} from "@/types/database";

export default function OwnerVisitsScreen() {
  const { colors, isDark } = useTheme();
  const upcomingDays = useMemo(() => getUpcomingDays(14), []);

  const [events, setEvents] = useState<CafeEvent[]>([]);
  const [visits, setVisits] = useState<OwnerPlannedVisit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filter for guest visits list ("all" or YYYY-MM-DD)
  const [selectedVisitDate, setSelectedVisitDate] = useState<string>("all");

  // Compact create/edit event form state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState(getTodayDateStr());
  const [eventTime, setEventTime] = useState("18:00");
  const [badge, setBadge] = useState<CafeEventBadge>("event");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [evList, visitList] = await Promise.all([
        fetchCafeEvents(),
        fetchOwnerPlannedVisits(),
      ]);
      setEvents(evList);
      setVisits(visitList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Count how many guests planned a visit per date
  const visitCountByDate = useMemo(() => {
    const map: Record<string, number> = {};
    for (const v of visits) {
      map[v.visit_date] = (map[v.visit_date] ?? 0) + 1;
    }
    return map;
  }, [visits]);

  const eventDatesSet = useMemo(
    () => new Set(events.map((e) => e.event_date)),
    [events]
  );

  const filteredVisits = useMemo(() => {
    if (selectedVisitDate === "all") return visits;
    return visits.filter((v) => v.visit_date === selectedVisitDate);
  }, [visits, selectedVisitDate]);

  const openCreateForm = () => {
    triggerHapticSelection();
    setEditingId(null);
    setTitle("");
    setEventDate(
      selectedVisitDate !== "all" ? selectedVisitDate : getTodayDateStr()
    );
    setEventTime("18:00");
    setBadge("event");
    setDescription("");
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (ev: CafeEvent) => {
    triggerHapticSelection();
    setEditingId(ev.id);
    setTitle(ev.title);
    setEventDate(ev.event_date);
    setEventTime(ev.event_time);
    setBadge(ev.badge);
    setDescription(ev.description ?? "");
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setFormError(null);
  };

  const handleSaveEvent = async () => {
    const cleanTitle = title.trim();
    const cleanDate = eventDate.trim();
    const cleanTime = eventTime.trim();

    if (cleanTitle.length < 2) {
      setFormError("Введите название события (минимум 2 символа)");
      return;
    }
    if (!isValidYmd(cleanDate)) {
      setFormError("Укажите дату в формате ГГГГ-ММ-ДД (например, 2026-12-25)");
      return;
    }
    if (!isValidTimeHHmm(cleanTime)) {
      setFormError("Укажите время в формате ЧЧ:ММ (например, 18:00)");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await updateCafeEvent(editingId, {
          title: cleanTitle,
          description: description.trim() || null,
          event_date: cleanDate,
          event_time: cleanTime,
          badge,
        });
      } else {
        await createCafeEvent({
          title: cleanTitle,
          description: description.trim() || null,
          event_date: cleanDate,
          event_time: cleanTime,
          badge,
        });
      }
      triggerHapticNotification("success");
      closeForm();
      await loadData();
    } catch (e: any) {
      setFormError(e?.message ?? "Не удалось сохранить событие");
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteEvent = (ev: CafeEvent) => {
    const performDelete = async () => {
      try {
        await deleteCafeEvent(ev.id);
        triggerHapticImpact("medium");
        setEvents((prev) => prev.filter((item) => item.id !== ev.id));
        if (editingId === ev.id) closeForm();
      } catch (e: any) {
        const msg = e?.message ?? "Не удалось удалить событие";
        if (Platform.OS === "web") {
          window.alert(msg);
        } else {
          Alert.alert("Ошибка", msg);
        }
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm(`Удалить событие «${ev.title}»?`)) {
        performDelete();
      }
    } else {
      Alert.alert(
        "Удалить событие",
        `Удалить «${ev.title}» из календаря гостей?`,
        [
          { text: "Отмена", style: "cancel" },
          { text: "Удалить", style: "destructive", onPress: performDelete },
        ]
      );
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <BrandLogo size={34} rounded />
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Визиты</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              События кофейни и планы гостей
            </Text>
          </View>
        </View>
        <ThemeToggleButton size={38} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
            />
          }
        >
          {/* Primary CTA: + Добавить событие (Caramel #C87D4B) */}
          <Pressable
            onPress={() => (formOpen ? closeForm() : openCreateForm())}
            style={[
              styles.addEventBtn,
              {
                backgroundColor: formOpen ? colors.cardElevated : PALETTE.caramel,
                borderColor: formOpen ? colors.border : PALETTE.caramel,
              },
            ]}
          >
            {formOpen ? (
              <X size={18} color={colors.text} />
            ) : (
              <Plus size={18} color="#FAF6F0" />
            )}
            <Text
              style={[
                styles.addEventBtnText,
                { color: formOpen ? colors.text : "#FAF6F0" },
              ]}
            >
              {formOpen ? "Скрыть форму" : "+ Добавить событие"}
            </Text>
          </Pressable>

          {/* Compact Create / Edit Event Form */}
          {formOpen ? (
            <View
              style={[
                styles.formCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.formHeader}>
                <View style={styles.formHeaderTitleWrap}>
                  <Sparkles size={16} color={PALETTE.caramel} />
                  <Text style={[styles.formTitle, { color: colors.text }]}>
                    {editingId ? "Редактировать событие" : "Новое событие кофейни"}
                  </Text>
                </View>
                <Pressable onPress={closeForm} hitSlop={8}>
                  <X size={18} color={colors.textMuted} />
                </Pressable>
              </View>

              {/* Title */}
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Название
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Например: Новогодний каппинг, Живая музыка"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.cardElevated,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />

              {/* Badge Type */}
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Тип
              </Text>
              <View style={styles.pillsRow}>
                {EVENT_BADGES.map((item) => {
                  const active = badge === item.key;
                  const meta = getEventBadgeStyle(item.key, isDark);
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => {
                        triggerHapticSelection();
                        setBadge(item.key);
                      }}
                      style={[
                        styles.typePill,
                        {
                          backgroundColor: active
                            ? PALETTE.caramel
                            : colors.cardElevated,
                          borderColor: active ? PALETTE.caramel : colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.typeDot,
                          {
                            backgroundColor: active ? "#FAF6F0" : meta.dot,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.typePillText,
                          { color: active ? "#FAF6F0" : colors.text },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Date quick strip + manual input */}
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Дата
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.miniDateStrip}
              >
                {upcomingDays.slice(0, 10).map((day) => {
                  const selected = eventDate === day.dateStr;
                  return (
                    <Pressable
                      key={day.dateStr}
                      onPress={() => {
                        triggerHapticSelection();
                        setEventDate(day.dateStr);
                      }}
                      style={[
                        styles.miniDateChip,
                        {
                          backgroundColor: selected
                            ? PALETTE.caramel
                            : colors.cardElevated,
                          borderColor: selected ? PALETTE.caramel : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.miniDateWeekday,
                          { color: selected ? "#FAF6F0" : colors.textMuted },
                        ]}
                      >
                        {day.weekdayShort}
                      </Text>
                      <Text
                        style={[
                          styles.miniDateNum,
                          { color: selected ? "#FAF6F0" : colors.text },
                        ]}
                      >
                        {day.dayNum} {day.monthShort}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.dateTimeRow}>
                <View style={{ flex: 1 }}>
                  <TextInput
                    value={eventDate}
                    onChangeText={setEventDate}
                    placeholder="2026-12-25"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.cardElevated,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />
                </View>
                <View style={{ width: 112 }}>
                  <TextInput
                    value={eventTime}
                    onChangeText={setEventTime}
                    placeholder="18:00"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.cardElevated,
                        borderColor: colors.border,
                        color: colors.text,
                        textAlign: "center",
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Time presets */}
              <View style={styles.timePresetsRow}>
                {EVENT_TIME_PRESETS.map((t) => {
                  const active = eventTime === t;
                  return (
                    <Pressable
                      key={t}
                      onPress={() => {
                        triggerHapticSelection();
                        setEventTime(t);
                      }}
                      style={[
                        styles.timeChip,
                        {
                          backgroundColor: active
                            ? PALETTE.caramel
                            : colors.cardElevated,
                          borderColor: active ? PALETTE.caramel : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.timeChipText,
                          { color: active ? "#FAF6F0" : colors.textSecondary },
                        ]}
                      >
                        {t}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Description */}
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Описание (необязательно)
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Коротко расскажите гостям о событии..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
                style={[
                  styles.input,
                  styles.textarea,
                  {
                    backgroundColor: colors.cardElevated,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />

              {formError ? (
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {formError}
                </Text>
              ) : null}

              <View style={styles.formActions}>
                <Pressable
                  onPress={closeForm}
                  style={[
                    styles.cancelBtn,
                    {
                      backgroundColor: colors.cardElevated,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.cancelBtnText, { color: colors.text }]}>
                    Отмена
                  </Text>
                </Pressable>
                <Pressable
                  onPress={handleSaveEvent}
                  disabled={saving}
                  style={[
                    styles.saveBtn,
                    {
                      backgroundColor: PALETTE.caramel,
                      opacity: saving ? 0.65 : 1,
                    },
                  ]}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FAF6F0" />
                  ) : (
                    <Text style={styles.saveBtnText}>
                      {editingId ? "Сохранить" : "Опубликовать"}
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* Active Cafe Events List */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Активные события кофейни
            </Text>
            <View
              style={[
                styles.countPill,
                {
                  backgroundColor: isDark
                    ? "rgba(224, 154, 100, 0.16)"
                    : "rgba(200, 125, 75, 0.14)",
                },
              ]}
            >
              <Text style={[styles.countPillText, { color: colors.accent }]}>
                {events.length}
              </Text>
            </View>
          </View>

          {events.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Sparkles size={22} color={colors.accent} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Пока нет активных событий
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                Нажмите «+ Добавить событие», чтобы гости сразу увидели его в
                календаре визитов.
              </Text>
            </View>
          ) : (
            <View style={styles.eventsList}>
              {events.map((ev) => {
                const badgeStyle = getEventBadgeStyle(ev.badge, isDark);
                const plannedOnDate = visitCountByDate[ev.event_date] ?? 0;

                return (
                  <View
                    key={ev.id}
                    style={[
                      styles.eventCard,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.eventTopRow}>
                      <View
                        style={[
                          styles.badgePill,
                          { backgroundColor: badgeStyle.bg },
                        ]}
                      >
                        <View
                          style={[
                            styles.badgeDot,
                            { backgroundColor: badgeStyle.dot },
                          ]}
                        />
                        <Text
                          style={[
                            styles.badgeText,
                            { color: badgeStyle.text },
                          ]}
                        >
                          {badgeStyle.label}
                        </Text>
                      </View>

                      <View style={styles.eventActions}>
                        <Pressable
                          onPress={() => openEditForm(ev)}
                          hitSlop={8}
                          style={[
                            styles.iconActionBtn,
                            {
                              backgroundColor: colors.cardElevated,
                              borderColor: colors.border,
                            },
                          ]}
                          accessibilityLabel="Редактировать событие"
                        >
                          <Pencil size={14} color={colors.textSecondary} />
                        </Pressable>
                        <Pressable
                          onPress={() => confirmDeleteEvent(ev)}
                          hitSlop={8}
                          style={[
                            styles.iconActionBtn,
                            {
                              backgroundColor: colors.dangerSoft,
                              borderColor: "transparent",
                            },
                          ]}
                          accessibilityLabel="Удалить событие"
                        >
                          <Trash2 size={14} color={colors.danger} />
                        </Pressable>
                      </View>
                    </View>

                    <Text style={[styles.eventTitle, { color: colors.text }]}>
                      {ev.title}
                    </Text>

                    {ev.description ? (
                      <Text
                        style={[
                          styles.eventDesc,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {ev.description}
                      </Text>
                    ) : null}

                    <View
                      style={[
                        styles.eventFooter,
                        { borderTopColor: colors.border },
                      ]}
                    >
                      <View style={styles.eventMetaRow}>
                        <View style={styles.metaItem}>
                          <Calendar size={13} color={colors.textMuted} />
                          <Text
                            style={[
                              styles.metaText,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {formatDateRu(ev.event_date)}
                          </Text>
                        </View>
                        <View style={styles.metaItem}>
                          <Clock size={13} color={colors.textMuted} />
                          <Text
                            style={[
                              styles.metaText,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {ev.event_time}
                          </Text>
                        </View>
                      </View>

                      <Pressable
                        onPress={() => {
                          triggerHapticSelection();
                          setSelectedVisitDate(ev.event_date);
                        }}
                        style={[
                          styles.guestCountPill,
                          {
                            backgroundColor:
                              plannedOnDate > 0
                                ? colors.evergreenSoft
                                : colors.cardElevated,
                          },
                        ]}
                      >
                        <Users
                          size={13}
                          color={
                            plannedOnDate > 0
                              ? colors.evergreen
                              : colors.textMuted
                          }
                        />
                        <Text
                          style={[
                            styles.guestCountText,
                            {
                              color:
                                plannedOnDate > 0
                                  ? colors.evergreen
                                  : colors.textMuted,
                            },
                          ]}
                        >
                          {pluralizeGuests(plannedOnDate)}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Planned Guest Visits Section */}
          <View style={[styles.sectionHeader, { marginTop: 22 }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Запланированные визиты гостей
            </Text>
            <Text style={[styles.sectionSubCount, { color: colors.textMuted }]}>
              {filteredVisits.length}
            </Text>
          </View>

          {/* Filter Strip */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterStrip}
          >
            <Pressable
              onPress={() => {
                triggerHapticSelection();
                setSelectedVisitDate("all");
              }}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    selectedVisitDate === "all"
                      ? isDark
                        ? PALETTE.caramelLight
                        : PALETTE.espresso
                      : colors.card,
                  borderColor:
                    selectedVisitDate === "all" ? "transparent" : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  {
                    color:
                      selectedVisitDate === "all"
                        ? isDark
                          ? PALETTE.espressoDeep
                          : "#FAF6F0"
                        : colors.text,
                  },
                ]}
              >
                Все ({visits.length})
              </Text>
            </Pressable>

            {upcomingDays.map((day) => {
              const active = selectedVisitDate === day.dateStr;
              const hasEvent = eventDatesSet.has(day.dateStr);
              const count = visitCountByDate[day.dateStr] ?? 0;
              return (
                <Pressable
                  key={day.dateStr}
                  onPress={() => {
                    triggerHapticSelection();
                    setSelectedVisitDate(day.dateStr);
                  }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active
                        ? isDark
                          ? PALETTE.caramelLight
                          : PALETTE.espresso
                        : colors.card,
                      borderColor: active ? "transparent" : colors.border,
                    },
                  ]}
                >
                  {hasEvent ? (
                    <View
                      style={[
                        styles.caramelMiniDot,
                        {
                          backgroundColor: active
                            ? isDark
                              ? PALETTE.espressoDeep
                              : PALETTE.caramelLight
                            : PALETTE.caramel,
                        },
                      ]}
                    />
                  ) : null}
                  <Text
                    style={[
                      styles.filterChipText,
                      {
                        color: active
                          ? isDark
                            ? PALETTE.espressoDeep
                            : "#FAF6F0"
                          : colors.text,
                      },
                    ]}
                  >
                    {day.dayNum} {day.monthShort}
                    {count > 0 ? ` · ${count}` : ""}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {filteredVisits.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                На выбранную дату пока нет запланированных визитов.
              </Text>
            </View>
          ) : (
            <View style={styles.visitsList}>
              {filteredVisits.map((v) => {
                const isTakeaway = v.visit_format === "takeaway";
                return (
                  <View
                    key={v.id}
                    style={[
                      styles.visitRow,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.visitTimeBox,
                        { backgroundColor: colors.cardElevated },
                      ]}
                    >
                      <Text
                        style={[styles.visitTimeText, { color: colors.text }]}
                      >
                        {v.visit_time}
                      </Text>
                      <Text
                        style={[
                          styles.visitDateText,
                          { color: colors.textMuted },
                        ]}
                      >
                        {formatShortDateRu(v.visit_date)}
                      </Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={styles.visitGuestRow}>
                        <Text
                          style={[
                            styles.visitGuestName,
                            { color: colors.text },
                          ]}
                        >
                          {v.guest_name}
                        </Text>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 6,
                          }}
                        >
                          <View
                            style={{
                              paddingHorizontal: 8,
                              paddingVertical: 2,
                              borderRadius: 8,
                              backgroundColor: isTakeaway
                                ? isDark
                                  ? "rgba(224, 154, 100, 0.2)"
                                  : "rgba(200, 125, 75, 0.14)"
                                : colors.evergreenSoft,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 11,
                                fontWeight: "700",
                                color: isTakeaway
                                  ? colors.accent
                                  : colors.evergreen,
                              }}
                            >
                              {VISIT_FORMAT_LABELS[v.visit_format ?? "dine_in"]}
                            </Text>
                          </View>
                          {v.card_code ? (
                            <Text
                              style={[
                                styles.visitCardCode,
                                { color: colors.textMuted },
                              ]}
                            >
                              {v.card_code}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                      {v.note ? (
                        <Text
                          style={[
                            styles.visitNote,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {v.note}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    maxWidth: 740,
    width: "100%",
    alignSelf: "center",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 34,
    maxWidth: 560,
    width: "100%",
    alignSelf: "center",
  },
  addEventBtn: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 16,
  },
  addEventBtnText: {
    fontSize: 15,
    fontWeight: "700",
  },
  formCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
  },
  formHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  formHeaderTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  textarea: {
    minHeight: 72,
    textAlignVertical: "top",
  },
  pillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  typeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  typePillText: {
    fontSize: 12,
    fontWeight: "600",
  },
  miniDateStrip: {
    gap: 8,
    paddingBottom: 10,
  },
  miniDateChip: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    alignItems: "center",
  },
  miniDateWeekday: {
    fontSize: 10,
    fontWeight: "600",
  },
  miniDateNum: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 1,
  },
  dateTimeRow: {
    flexDirection: "row",
    gap: 10,
  },
  timePresetsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  timeChip: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  timeChipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  errorText: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: "600",
  },
  formActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  cancelBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: "600",
  },
  saveBtn: {
    flex: 1.4,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: {
    color: "#FAF6F0",
    fontSize: 14,
    fontWeight: "700",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  sectionSubCount: {
    fontSize: 13,
    fontWeight: "700",
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  countPillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    alignItems: "center",
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginTop: 2,
  },
  emptySub: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  eventsList: {
    gap: 12,
  },
  eventCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
  },
  eventTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  badgePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  eventActions: {
    flexDirection: "row",
    gap: 6,
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  eventDesc: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  eventFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  eventMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    fontWeight: "600",
  },
  guestCountPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  guestCountText: {
    fontSize: 12,
    fontWeight: "700",
  },
  filterStrip: {
    gap: 8,
    paddingBottom: 12,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  caramelMiniDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  visitsList: {
    gap: 10,
  },
  visitRow: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  visitTimeBox: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: "center",
    minWidth: 66,
  },
  visitTimeText: {
    fontSize: 14,
    fontWeight: "800",
  },
  visitDateText: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: 1,
  },
  visitGuestRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  visitGuestName: {
    fontSize: 14,
    fontWeight: "700",
  },
  visitCardCode: {
    fontSize: 11,
    fontWeight: "600",
  },
  visitNote: {
    fontSize: 12,
    marginTop: 3,
  },
});
