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
  Check,
  Clock,
  Sparkles,
  Trash2,
} from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { PALETTE } from "@/constants/theme";
import {
  createPlannedVisit,
  deletePlannedVisit,
  fetchCafeEvents,
  fetchMyPlannedVisits,
} from "@/lib/api";
import {
  formatDateRu,
  formatShortDateRu,
  getEventBadgeStyle,
  getTodayDateStr,
  getUpcomingDays,
  VISIT_TIME_SLOTS,
} from "@/lib/calendar";
import {
  triggerHapticImpact,
  triggerHapticNotification,
  triggerHapticSelection,
} from "@/lib/haptics";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggleButton } from "@/components/ThemeToggleButton";
import type { CafeEvent, PlannedVisit } from "@/types/database";

export default function GuestVisitsCalendarScreen() {
  const { colors, isDark } = useTheme();
  const upcomingDays = useMemo(() => getUpcomingDays(14), []);

  const [events, setEvents] = useState<CafeEvent[]>([]);
  const [myVisits, setMyVisits] = useState<PlannedVisit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateStr());
  const [selectedTime, setSelectedTime] = useState<string>("18:00");
  const [note, setNote] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [rsvpEventId, setRsvpEventId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [evList, visitList] = await Promise.all([
        fetchCafeEvents(),
        fetchMyPlannedVisits(),
      ]);
      setEvents(evList);
      setMyVisits(visitList);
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

  const eventDatesSet = useMemo(
    () => new Set(events.map((e) => e.event_date)),
    [events]
  );

  const myVisitDatesSet = useMemo(
    () => new Set(myVisits.map((v) => v.visit_date)),
    [myVisits]
  );

  const eventsOnSelectedDate = useMemo(
    () => events.filter((e) => e.event_date === selectedDate),
    [events, selectedDate]
  );

  const isGoingToEvent = useCallback(
    (ev: CafeEvent) =>
      myVisits.some(
        (v) => v.visit_date === ev.event_date && v.visit_time === ev.event_time
      ),
    [myVisits]
  );

  const showToast = (message: string) => {
    setFeedback(message);
    setTimeout(() => {
      setFeedback((cur) => (cur === message ? null : cur));
    }, 3200);
  };

  const handlePlanVisit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const created = await createPlannedVisit({
        visit_date: selectedDate,
        visit_time: selectedTime,
        note: note.trim() || null,
      });
      setMyVisits((prev) =>
        [...prev, created].sort((a, b) =>
          `${a.visit_date} ${a.visit_time}`.localeCompare(
            `${b.visit_date} ${b.visit_time}`
          )
        )
      );
      setNote("");
      triggerHapticNotification("success");
      showToast(
        `Визит запланирован на ${formatShortDateRu(selectedDate)} в ${selectedTime}`
      );
    } catch (e: any) {
      const msg = e?.message ?? "Не удалось запланировать визит";
      if (Platform.OS === "web") {
        window.alert(msg);
      } else {
        Alert.alert("Ошибка", msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  // «Пойду» button: auto-fills date & time in the form AND immediately records RSVP in planned_visits
  const handleGoToEvent = async (ev: CafeEvent) => {
    triggerHapticImpact("medium");
    setSelectedDate(ev.event_date);
    setSelectedTime(ev.event_time);
    setNote(`На событие: ${ev.title}`);

    if (isGoingToEvent(ev)) {
      showToast(`Вы уже записаны на «${ev.title}»`);
      return;
    }

    setRsvpEventId(ev.id);
    try {
      const created = await createPlannedVisit({
        visit_date: ev.event_date,
        visit_time: ev.event_time,
        note: `На событие: ${ev.title}`,
      });
      setMyVisits((prev) =>
        [...prev, created].sort((a, b) =>
          `${a.visit_date} ${a.visit_time}`.localeCompare(
            `${b.visit_date} ${b.visit_time}`
          )
        )
      );
      setNote("");
      triggerHapticNotification("success");
      showToast(
        `Вы идёте на «${ev.title}» · ${formatShortDateRu(ev.event_date)}, ${ev.event_time}`
      );
    } catch (e: any) {
      const msg = e?.message ?? "Не удалось записаться на событие";
      if (Platform.OS === "web") {
        window.alert(msg);
      } else {
        Alert.alert("Ошибка", msg);
      }
    } finally {
      setRsvpEventId(null);
    }
  };

  const handleDeleteVisit = (visit: PlannedVisit) => {
    const performDelete = async () => {
      try {
        await deletePlannedVisit(visit.id);
        triggerHapticSelection();
        setMyVisits((prev) => prev.filter((v) => v.id !== visit.id));
      } catch (e: any) {
        const msg = e?.message ?? "Не удалось отменить визит";
        if (Platform.OS === "web") {
          window.alert(msg);
        } else {
          Alert.alert("Ошибка", msg);
        }
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm("Отменить запланированный визит?")) {
        performDelete();
      }
    } else {
      Alert.alert("Отменить визит", "Удалить этот визит из вашего календаря?", [
        { text: "Оставить", style: "cancel" },
        { text: "Отменить", style: "destructive", onPress: performDelete },
      ]);
    }
  };

  const renderEventCard = (ev: CafeEvent, compact = false) => {
    const badgeStyle = getEventBadgeStyle(ev.badge, isDark);
    const going = isGoingToEvent(ev);
    const busy = rsvpEventId === ev.id;

    return (
      <Pressable
        key={ev.id}
        onPress={() => {
          triggerHapticSelection();
          setSelectedDate(ev.event_date);
          setSelectedTime(ev.event_time);
        }}
        style={[
          styles.eventCard,
          {
            backgroundColor: colors.card,
            borderColor:
              ev.event_date === selectedDate && !compact
                ? PALETTE.caramel
                : colors.border,
          },
        ]}
      >
        <View style={styles.eventCardTop}>
          <View style={[styles.badgePill, { backgroundColor: badgeStyle.bg }]}>
            <View
              style={[styles.badgeDot, { backgroundColor: badgeStyle.dot }]}
            />
            <Text style={[styles.badgeText, { color: badgeStyle.text }]}>
              {badgeStyle.label}
            </Text>
          </View>

          <View style={styles.eventDateTimeBadge}>
            <Calendar size={12} color={colors.textMuted} />
            <Text style={[styles.eventDateTimeText, { color: colors.textSecondary }]}>
              {formatShortDateRu(ev.event_date)} · {ev.event_time}
            </Text>
          </View>
        </View>

        <Text style={[styles.eventTitle, { color: colors.text }]}>
          {ev.title}
        </Text>

        {ev.description ? (
          <Text style={[styles.eventDesc, { color: colors.textSecondary }]}>
            {ev.description}
          </Text>
        ) : null}

        <View style={styles.eventBottomRow}>
          <Text style={[styles.eventVenueHint, { color: colors.textMuted }]}>
            QAZBEK&apos;S COFFEE · {formatDateRu(ev.event_date)}
          </Text>

          <Pressable
            onPress={() => handleGoToEvent(ev)}
            disabled={busy}
            style={[
              styles.goBtn,
              {
                backgroundColor: going ? colors.evergreen : PALETTE.caramel,
                opacity: busy ? 0.7 : 1,
              },
            ]}
          >
            {busy ? (
              <ActivityIndicator size="small" color="#FAF6F0" />
            ) : going ? (
              <>
                <Check size={14} color="#FAF6F0" />
                <Text style={styles.goBtnText}>Вы идёте</Text>
              </>
            ) : (
              <Text style={styles.goBtnText}>Пойду</Text>
            )}
          </Pressable>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <BrandLogo size={34} rounded />
          <View>
            <Text style={[styles.title, { color: colors.text }]}>
              Календарь визитов
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Планируйте кофе и события кофейни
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
          {feedback ? (
            <View
              style={[
                styles.toastBanner,
                { backgroundColor: colors.evergreen },
              ]}
            >
              <Check size={15} color="#FAF6F0" />
              <Text style={styles.toastText}>{feedback}</Text>
            </View>
          ) : null}

          {/* Date Picker Strip with Caramel Event Indicator Dots */}
          <View style={styles.stripHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Выберите дату
            </Text>
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: PALETTE.caramel },
                  ]}
                />
                <Text style={[styles.legendText, { color: colors.textMuted }]}>
                  Событие
                </Text>
              </View>
              <View style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: colors.evergreen },
                  ]}
                />
                <Text style={[styles.legendText, { color: colors.textMuted }]}>
                  Мой визит
                </Text>
              </View>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dateStrip}
          >
            {upcomingDays.map((day) => {
              const selected = selectedDate === day.dateStr;
              const hasEvent = eventDatesSet.has(day.dateStr);
              const hasVisit = myVisitDatesSet.has(day.dateStr);

              return (
                <Pressable
                  key={day.dateStr}
                  onPress={() => {
                    triggerHapticSelection();
                    setSelectedDate(day.dateStr);
                  }}
                  style={[
                    styles.dateCard,
                    {
                      backgroundColor: selected
                        ? isDark
                          ? PALETTE.caramelLight
                          : PALETTE.espresso
                        : colors.card,
                      borderColor: selected
                        ? "transparent"
                        : hasEvent
                          ? PALETTE.caramel
                          : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dateWeekday,
                      {
                        color: selected
                          ? isDark
                            ? PALETTE.espressoDeep
                            : "#D5C7BC"
                          : colors.textMuted,
                      },
                    ]}
                  >
                    {day.weekdayShort}
                  </Text>
                  <Text
                    style={[
                      styles.dateDayNum,
                      {
                        color: selected
                          ? isDark
                            ? PALETTE.espressoDeep
                            : "#FAF6F0"
                          : colors.text,
                      },
                    ]}
                  >
                    {day.dayNum}
                  </Text>
                  <Text
                    style={[
                      styles.dateMonth,
                      {
                        color: selected
                          ? isDark
                            ? PALETTE.espressoDeep
                            : "#D5C7BC"
                          : colors.textMuted,
                      },
                    ]}
                  >
                    {day.monthShort}
                  </Text>

                  {/* Indicator Dots Row */}
                  <View style={styles.dotsRow}>
                    {hasEvent ? (
                      <View
                        style={[
                          styles.caramelEventDot,
                          {
                            backgroundColor: selected
                              ? isDark
                                ? PALETTE.espressoDeep
                                : PALETTE.caramelLight
                              : PALETTE.caramel,
                          },
                        ]}
                      />
                    ) : null}
                    {hasVisit ? (
                      <View
                        style={[
                          styles.visitGreenDot,
                          {
                            backgroundColor: selected
                              ? isDark
                                ? PALETTE.evergreen
                                : "#7ED4AD"
                              : colors.evergreen,
                          },
                        ]}
                      />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Events on Selected Date (shown immediately below the date strip) */}
          {eventsOnSelectedDate.length > 0 ? (
            <View style={styles.selectedDateEventsSection}>
              <View style={styles.sectionHeaderRow}>
                <Sparkles size={16} color={PALETTE.caramel} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  События · {formatDateRu(selectedDate)}
                </Text>
              </View>
              <View style={styles.cardsStack}>
                {eventsOnSelectedDate.map((ev) => renderEventCard(ev, false))}
              </View>
            </View>
          ) : null}

          {/* Plan a Visit Form */}
          <View
            style={[
              styles.planCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.planHeader}>
              <Clock size={16} color={colors.accent} />
              <Text style={[styles.planTitle, { color: colors.text }]}>
                Запланировать визит · {formatDateRu(selectedDate)}
              </Text>
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Удобное время
            </Text>
            <View style={styles.timeGrid}>
              {VISIT_TIME_SLOTS.map((slot) => {
                const active = selectedTime === slot;
                return (
                  <Pressable
                    key={slot}
                    onPress={() => {
                      triggerHapticSelection();
                      setSelectedTime(slot);
                    }}
                    style={[
                      styles.timeSlotBtn,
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
                        styles.timeSlotText,
                        { color: active ? "#FAF6F0" : colors.text },
                      ]}
                    >
                      {slot}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Пожелание или напиток (необязательно)
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Например: Капучино 350 мл и столик у окна"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.noteInput,
                {
                  backgroundColor: colors.cardElevated,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Pressable
              onPress={handlePlanVisit}
              disabled={submitting}
              style={[
                styles.planSubmitBtn,
                {
                  backgroundColor: isDark
                    ? PALETTE.caramelLight
                    : PALETTE.espresso,
                  opacity: submitting ? 0.65 : 1,
                },
              ]}
            >
              {submitting ? (
                <ActivityIndicator
                  size="small"
                  color={isDark ? PALETTE.espressoDeep : "#FAF6F0"}
                />
              ) : (
                <Text
                  style={[
                    styles.planSubmitText,
                    { color: isDark ? PALETTE.espressoDeep : "#FAF6F0" },
                  ]}
                >
                  Запланировать на {selectedTime}
                </Text>
              )}
            </Pressable>
          </View>

          {/* Upcoming Cafe Events Block */}
          <View style={styles.upcomingBlock}>
            <View style={styles.sectionHeaderRow}>
              <Sparkles size={16} color={PALETTE.caramel} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Ближайшие события QAZBEK&apos;S COFFEE
              </Text>
            </View>

            {events.length === 0 ? (
              <View
                style={[
                  styles.emptyBox,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  Скоро здесь появятся каппинги, акции и вечера живой музыки!
                </Text>
              </View>
            ) : (
              <View style={styles.cardsStack}>
                {events.map((ev) => renderEventCard(ev, true))}
              </View>
            )}
          </View>

          {/* My Planned Visits List */}
          <View style={styles.myVisitsBlock}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Мои запланированные визиты
            </Text>

            {myVisits.length === 0 ? (
              <View
                style={[
                  styles.emptyBox,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    marginTop: 10,
                  },
                ]}
              >
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  У вас пока нет запланированных визитов. Выберите время выше
                  или нажмите «Пойду» на событии кофейни.
                </Text>
              </View>
            ) : (
              <View style={[styles.cardsStack, { marginTop: 10 }]}>
                {myVisits.map((v) => (
                  <View
                    key={v.id}
                    style={[
                      styles.myVisitRow,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.myVisitTimePill,
                        { backgroundColor: colors.evergreenSoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.myVisitTimeText,
                          { color: colors.evergreen },
                        ]}
                      >
                        {v.visit_time}
                      </Text>
                      <Text
                        style={[
                          styles.myVisitDateText,
                          { color: colors.evergreen },
                        ]}
                      >
                        {formatShortDateRu(v.visit_date)}
                      </Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text
                        style={[styles.myVisitTitle, { color: colors.text }]}
                      >
                        {formatDateRu(v.visit_date)}
                      </Text>
                      {v.note ? (
                        <Text
                          style={[
                            styles.myVisitNote,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {v.note}
                        </Text>
                      ) : (
                        <Text
                          style={[
                            styles.myVisitNote,
                            { color: colors.textMuted },
                          ]}
                        >
                          Кофейный визит в QAZBEK&apos;S COFFEE
                        </Text>
                      )}
                    </View>

                    <Pressable
                      onPress={() => handleDeleteVisit(v)}
                      hitSlop={8}
                      style={[
                        styles.deleteVisitBtn,
                        { backgroundColor: colors.dangerSoft },
                      ]}
                      accessibilityLabel="Отменить визит"
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </View>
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
    paddingBottom: 36,
    maxWidth: 520,
    width: "100%",
    alignSelf: "center",
  },
  toastBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    marginBottom: 14,
  },
  toastText: {
    color: "#FAF6F0",
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  stripHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    fontWeight: "600",
  },
  dateStrip: {
    gap: 8,
    paddingBottom: 6,
  },
  dateCard: {
    width: 58,
    borderRadius: 16,
    borderWidth: 1.2,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  dateWeekday: {
    fontSize: 11,
    fontWeight: "600",
  },
  dateDayNum: {
    fontSize: 18,
    fontWeight: "800",
    marginTop: 2,
  },
  dateMonth: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 1,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    marginTop: 6,
    minHeight: 8,
  },
  caramelEventDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  visitGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  selectedDateEventsSection: {
    marginTop: 16,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 10,
  },
  cardsStack: {
    gap: 10,
  },
  eventCard: {
    borderRadius: 20,
    borderWidth: 1.2,
    padding: 15,
  },
  eventCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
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
  eventDateTimeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  eventDateTimeText: {
    fontSize: 12,
    fontWeight: "600",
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
  eventBottomRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  eventVenueHint: {
    fontSize: 11,
    fontWeight: "600",
    flex: 1,
  },
  goBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    minWidth: 96,
  },
  goBtnText: {
    color: "#FAF6F0",
    fontSize: 13,
    fontWeight: "700",
  },
  planCard: {
    marginTop: 18,
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
  },
  planHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  planTitle: {
    fontSize: 15,
    fontWeight: "700",
    flex: 1,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 6,
    marginBottom: 8,
  },
  timeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  timeSlotBtn: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 66,
    alignItems: "center",
  },
  timeSlotText: {
    fontSize: 13,
    fontWeight: "700",
  },
  noteInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  planSubmitBtn: {
    marginTop: 14,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  planSubmitText: {
    fontSize: 14,
    fontWeight: "700",
  },
  upcomingBlock: {
    marginTop: 22,
  },
  myVisitsBlock: {
    marginTop: 22,
  },
  emptyBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  myVisitRow: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  myVisitTimePill: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: "center",
    minWidth: 66,
  },
  myVisitTimeText: {
    fontSize: 14,
    fontWeight: "800",
  },
  myVisitDateText: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: 1,
  },
  myVisitTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  myVisitNote: {
    fontSize: 12,
    marginTop: 2,
  },
  deleteVisitBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});
