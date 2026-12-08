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
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Calendar,
  Check,
  Clock,
  Coffee,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { PALETTE } from "@/constants/theme";
import {
  createPlannedVisit,
  deletePlannedVisit,
  fetchCafeEvents,
  fetchHallLoad,
  fetchMyPlannedVisits,
} from "@/lib/api";
import {
  formatDateLocalized,
  formatShortDateLocalized,
  getEventBadgeStyle,
  getHallLoadInfo,
  getTodayDateStr,
  getUpcomingDays,
  getVisitFormatLabel,
  HALL_BUSY_THRESHOLD,
  VISIT_TIME_SLOTS,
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
  HallLoadSlot,
  PlannedVisit,
  VisitFormat,
} from "@/types/database";

export default function GuestVisitsCalendarScreen() {
  const { colors, isDark } = useTheme();
  const { lang, t } = useLanguage();
  const upcomingDays = useMemo(() => getUpcomingDays(14, lang), [lang]);

  const [events, setEvents] = useState<CafeEvent[]>([]);
  const [myVisits, setMyVisits] = useState<PlannedVisit[]>([]);
  const [hallLoad, setHallLoad] = useState<HallLoadSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateStr());
  const [selectedTime, setSelectedTime] = useState<string>("18:00");
  const [visitFormat, setVisitFormat] = useState<VisitFormat>("dine_in");
  const [submitting, setSubmitting] = useState(false);
  const [rsvpEventId, setRsvpEventId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [evList, visitList, loadList] = await Promise.all([
        fetchCafeEvents(),
        fetchMyPlannedVisits(),
        fetchHallLoad(),
      ]);
      setEvents(evList);
      setMyVisits(visitList);
      setHallLoad(loadList);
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

  const hallLoadMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of hallLoad) {
      map.set(`${s.visit_date}|${s.visit_time}`, s.dine_in_count);
    }
    return map;
  }, [hallLoad]);

  const getHallCount = useCallback(
    (date: string, time: string) => hallLoadMap.get(`${date}|${time}`) ?? 0,
    [hallLoadMap]
  );

  const selectedHallCount = getHallCount(selectedDate, selectedTime);
  const hallStatus = useMemo(
    () => getHallLoadInfo(selectedHallCount, isDark, lang),
    [selectedHallCount, isDark, lang]
  );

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
    }, 3000);
  };

  const handlePlanVisit = async (overrideFormat?: VisitFormat) => {
    if (submitting) return;
    const formatToSave = overrideFormat ?? visitFormat;
    if (overrideFormat) {
      setVisitFormat(overrideFormat);
    }

    setSubmitting(true);
    try {
      const created = await createPlannedVisit({
        visit_date: selectedDate,
        visit_time: selectedTime,
        visit_format: formatToSave,
        note: null,
      });
      setMyVisits((prev) =>
        [...prev, created].sort((a, b) =>
          `${a.visit_date} ${a.visit_time}`.localeCompare(
            `${b.visit_date} ${b.visit_time}`
          )
        )
      );
      if (formatToSave === "dine_in") {
        setHallLoad((prev) => {
          const idx = prev.findIndex(
            (s) => s.visit_date === selectedDate && s.visit_time === selectedTime
          );
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = {
              ...copy[idx],
              dine_in_count: copy[idx].dine_in_count + 1,
            };
            return copy;
          }
          return [
            ...prev,
            {
              visit_date: selectedDate,
              visit_time: selectedTime,
              dine_in_count: 1,
            },
          ];
        });
      }
      triggerHapticNotification("success");
      showToast(
        t("visits.toastSaved", {
          format: getVisitFormatLabel(formatToSave, lang),
          date: formatShortDateLocalized(selectedDate, lang),
          time: selectedTime,
        })
      );
    } catch (e: any) {
      const msg = e?.message ?? t("visits.errSave");
      if (Platform.OS === "web") {
        window.alert(msg);
      } else {
        Alert.alert(t("common.error"), msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoToEvent = async (ev: CafeEvent) => {
    triggerHapticImpact("medium");
    setSelectedDate(ev.event_date);
    setSelectedTime(ev.event_time);

    if (isGoingToEvent(ev)) {
      showToast(t("visits.toastAlreadyGoing", { title: ev.title }));
      return;
    }

    setRsvpEventId(ev.id);
    try {
      const created = await createPlannedVisit({
        visit_date: ev.event_date,
        visit_time: ev.event_time,
        visit_format: "dine_in",
        note: t("visits.eventNotePrefix", { title: ev.title }),
      });
      setMyVisits((prev) =>
        [...prev, created].sort((a, b) =>
          `${a.visit_date} ${a.visit_time}`.localeCompare(
            `${b.visit_date} ${b.visit_time}`
          )
        )
      );
      setHallLoad((prev) => {
        const idx = prev.findIndex(
          (s) => s.visit_date === ev.event_date && s.visit_time === ev.event_time
        );
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = {
            ...copy[idx],
            dine_in_count: copy[idx].dine_in_count + 1,
          };
          return copy;
        }
        return [
          ...prev,
          {
            visit_date: ev.event_date,
            visit_time: ev.event_time,
            dine_in_count: 1,
          },
        ];
      });
      triggerHapticNotification("success");
      showToast(t("visits.toastGoing", { title: ev.title }));
    } catch (e: any) {
      const msg = e?.message ?? t("visits.errRsvp");
      if (Platform.OS === "web") {
        window.alert(msg);
      } else {
        Alert.alert(t("common.error"), msg);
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
        if (visit.visit_format === "dine_in") {
          setHallLoad((prev) =>
            prev.map((s) =>
              s.visit_date === visit.visit_date &&
              s.visit_time === visit.visit_time
                ? { ...s, dine_in_count: Math.max(0, s.dine_in_count - 1) }
                : s
            )
          );
        }
      } catch (e: any) {
        const msg = e?.message ?? t("visits.errDelete");
        if (Platform.OS === "web") {
          window.alert(msg);
        } else {
          Alert.alert(t("common.error"), msg);
        }
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm(t("visits.confirmDeleteMsg"))) {
        performDelete();
      }
    } else {
      Alert.alert(
        t("visits.confirmDeleteTitle"),
        t("visits.confirmDeleteMsg"),
        [
          { text: t("visits.keepBtn"), style: "cancel" },
          {
            text: t("visits.removeBtn"),
            style: "destructive",
            onPress: performDelete,
          },
        ]
      );
    }
  };

  const renderEventCard = (ev: CafeEvent, compact = false) => {
    const badgeStyle = getEventBadgeStyle(ev.badge, isDark, lang);
    const going = isGoingToEvent(ev);
    const busy = rsvpEventId === ev.id;
    const isFull =
      getHallCount(ev.event_date, ev.event_time) >= HALL_BUSY_THRESHOLD;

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
            <Text
              style={[
                styles.eventDateTimeText,
                { color: colors.textSecondary },
              ]}
            >
              {formatShortDateLocalized(ev.event_date, lang)} · {ev.event_time}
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
          {isFull ? (
            <View
              style={[
                styles.eventFullPill,
                {
                  backgroundColor: isDark
                    ? "rgba(212, 163, 89, 0.2)"
                    : "rgba(212, 163, 89, 0.18)",
                },
              ]}
            >
              <Text
                style={[
                  styles.eventFullText,
                  { color: isDark ? "#F0CA86" : "#8A6218" },
                ]}
              >
                {t("visits.eventFull")}
              </Text>
            </View>
          ) : (
            <Text style={[styles.eventVenueHint, { color: colors.textMuted }]}>
              {formatDateLocalized(ev.event_date, lang)}
            </Text>
          )}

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
                <Text style={styles.goBtnText}>{t("visits.goingBtn")}</Text>
              </>
            ) : (
              <Text style={styles.goBtnText}>{t("visits.goBtn")}</Text>
            )}
          </Pressable>
        </View>
      </Pressable>
    );
  };

  const isHallBusy =
    visitFormat === "dine_in" && hallStatus.level === "busy";

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <BrandLogo size={34} rounded />
          <View>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("visits.title")}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {t("visits.subtitle")}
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
              {t("visits.date")}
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
                  {t("visits.legendEvent")}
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
                  {t("visits.legendPlan")}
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

          {/* Events on Selected Date */}
          {eventsOnSelectedDate.length > 0 ? (
            <View style={styles.selectedDateEventsSection}>
              <View style={styles.sectionHeaderRow}>
                <Sparkles size={16} color={PALETTE.caramel} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {t("visits.eventsOnDate", {
                    date: formatShortDateLocalized(selectedDate, lang),
                  })}
                </Text>
              </View>
              <View style={styles.cardsStack}>
                {eventsOnSelectedDate.map((ev) => renderEventCard(ev, false))}
              </View>
            </View>
          ) : null}

          {/* Lightweight Visit Planning Card */}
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
                {t("visits.planHeader", {
                  date: formatDateLocalized(selectedDate, lang),
                })}
              </Text>
            </View>

            {/* Format toggle: Dine-in / Takeaway */}
            <View style={styles.formatRow}>
              <Pressable
                onPress={() => {
                  triggerHapticSelection();
                  setVisitFormat("dine_in");
                }}
                style={[
                  styles.formatBtn,
                  {
                    backgroundColor:
                      visitFormat === "dine_in"
                        ? isDark
                          ? PALETTE.espressoSecondary
                          : PALETTE.espresso
                        : colors.cardElevated,
                    borderColor:
                      visitFormat === "dine_in"
                        ? isDark
                          ? PALETTE.caramelLight
                          : PALETTE.espresso
                        : colors.border,
                  },
                ]}
              >
                <Coffee
                  size={15}
                  color={
                    visitFormat === "dine_in" ? "#FAF6F0" : colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.formatBtnText,
                    {
                      color:
                        visitFormat === "dine_in" ? "#FAF6F0" : colors.text,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {t("visits.formatDineIn")}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerHapticSelection();
                  setVisitFormat("takeaway");
                }}
                style={[
                  styles.formatBtn,
                  {
                    backgroundColor:
                      visitFormat === "takeaway"
                        ? PALETTE.caramel
                        : colors.cardElevated,
                    borderColor:
                      visitFormat === "takeaway"
                        ? PALETTE.caramel
                        : colors.border,
                  },
                ]}
              >
                <ShoppingBag
                  size={15}
                  color={
                    visitFormat === "takeaway" ? "#FAF6F0" : PALETTE.caramel
                  }
                />
                <Text
                  style={[
                    styles.formatBtnText,
                    {
                      color:
                        visitFormat === "takeaway" ? "#FAF6F0" : colors.text,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {t("visits.formatTakeaway")}
                </Text>
              </Pressable>
            </View>

            {/* Time Slots */}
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

            {/* Hall Load Threshold Indicator */}
            {visitFormat === "dine_in" ? (
              <View
                style={[
                  styles.hallStatusBox,
                  { backgroundColor: hallStatus.bg },
                ]}
              >
                <View
                  style={[
                    styles.hallStatusDot,
                    { backgroundColor: hallStatus.dot },
                  ]}
                />
                <Text
                  style={[styles.hallStatusText, { color: hallStatus.text }]}
                >
                  {hallStatus.label}
                </Text>
              </View>
            ) : null}

            {/* Action Buttons: Accent on Takeaway */}
            {isHallBusy ? (
              <View style={styles.busyActionsWrap}>
                <Pressable
                  onPress={() => handlePlanVisit("takeaway")}
                  disabled={submitting}
                  style={[
                    styles.takeawayAccentBtn,
                    { opacity: submitting ? 0.65 : 1 },
                  ]}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#FAF6F0" />
                  ) : (
                    <>
                      <ShoppingBag size={16} color="#FAF6F0" />
                      <Text style={styles.takeawayAccentText}>
                        {t("visits.ctaTakeaway", { time: selectedTime })}
                      </Text>
                    </>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => handlePlanVisit("dine_in")}
                  disabled={submitting}
                  style={[
                    styles.secondaryHallBtn,
                    {
                      backgroundColor: colors.cardElevated,
                      borderColor: colors.border,
                      opacity: submitting ? 0.65 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.secondaryHallText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {t("visits.ctaDineIn", { time: selectedTime })}
                  </Text>
                </Pressable>
              </View>
            ) : visitFormat === "takeaway" ? (
              <Pressable
                onPress={() => handlePlanVisit("takeaway")}
                disabled={submitting}
                style={[
                  styles.takeawayAccentBtn,
                  { marginTop: 14, opacity: submitting ? 0.65 : 1 },
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FAF6F0" />
                ) : (
                  <>
                    <ShoppingBag size={16} color="#FAF6F0" />
                    <Text style={styles.takeawayAccentText}>
                      {t("visits.ctaTakeaway", { time: selectedTime })}
                    </Text>
                  </>
                )}
              </Pressable>
            ) : (
              <Pressable
                onPress={() => handlePlanVisit("dine_in")}
                disabled={submitting}
                style={[
                  styles.planSubmitBtn,
                  {
                    backgroundColor: isDark
                      ? PALETTE.espressoSecondary
                      : PALETTE.espresso,
                    borderColor: isDark ? colors.border : "transparent",
                    opacity: submitting ? 0.65 : 1,
                  },
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FAF6F0" />
                ) : (
                  <Text style={styles.planSubmitText}>
                    {t("visits.ctaDineIn", { time: selectedTime })}
                  </Text>
                )}
              </Pressable>
            )}

            <Text style={[styles.noBookingCaption, { color: colors.textMuted }]}>
              {t("visits.noBookingCaption")}
            </Text>
          </View>

          {/* Upcoming Cafe Events Block */}
          <View style={styles.upcomingBlock}>
            <View style={styles.sectionHeaderRow}>
              <Sparkles size={16} color={PALETTE.caramel} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("visits.upcomingTitle")}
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
                  {t("visits.noEvents")}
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
              {t("visits.myVisits")}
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
                  {t("visits.emptyVisits")}
                </Text>
              </View>
            ) : (
              <View style={[styles.cardsStack, { marginTop: 10 }]}>
                {myVisits.map((v) => {
                  const isTakeaway = v.visit_format === "takeaway";
                  return (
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
                          {
                            backgroundColor: isTakeaway
                              ? isDark
                                ? "rgba(224, 154, 100, 0.18)"
                                : "rgba(200, 125, 75, 0.14)"
                              : colors.evergreenSoft,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.myVisitTimeText,
                            {
                              color: isTakeaway
                                ? colors.accent
                                : colors.evergreen,
                            },
                          ]}
                        >
                          {v.visit_time}
                        </Text>
                        <Text
                          style={[
                            styles.myVisitDateText,
                            {
                              color: isTakeaway
                                ? colors.accent
                                : colors.evergreen,
                            },
                          ]}
                        >
                          {formatShortDateLocalized(v.visit_date, lang)}
                        </Text>
                      </View>

                      <View style={{ flex: 1 }}>
                        <View style={styles.myVisitTopRow}>
                          <Text
                            style={[
                              styles.myVisitTitle,
                              { color: colors.text },
                            ]}
                          >
                            {formatDateLocalized(v.visit_date, lang)}
                          </Text>
                          <View
                            style={[
                              styles.miniFormatPill,
                              {
                                backgroundColor: isTakeaway
                                  ? isDark
                                    ? "rgba(224, 154, 100, 0.2)"
                                    : "rgba(200, 125, 75, 0.14)"
                                  : colors.cardElevated,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.miniFormatText,
                                {
                                  color: isTakeaway
                                    ? colors.accent
                                    : colors.textSecondary,
                                },
                              ]}
                            >
                              {getVisitFormatLabel(v.visit_format, lang)}
                            </Text>
                          </View>
                        </View>
                        {v.note ? (
                          <Text
                            style={[
                              styles.myVisitNote,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {v.note}
                          </Text>
                        ) : null}
                      </View>

                      <Pressable
                        onPress={() => handleDeleteVisit(v)}
                        hitSlop={8}
                        style={[
                          styles.deleteVisitBtn,
                          { backgroundColor: colors.dangerSoft },
                        ]}
                        accessibilityLabel={t("visits.confirmDeleteTitle")}
                      >
                        <Trash2 size={15} color={colors.danger} />
                      </Pressable>
                    </View>
                  );
                })}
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
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
  },
  eventFullPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  eventFullText: {
    fontSize: 12,
    fontWeight: "700",
  },
  goBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    minWidth: 84,
  },
  goBtnText: {
    color: "#FAF6F0",
    fontSize: 13,
    fontWeight: "700",
  },
  planCard: {
    marginTop: 16,
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
  },
  planHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  planTitle: {
    fontSize: 15,
    fontWeight: "700",
    flex: 1,
  },
  formatRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  formatBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.2,
  },
  formatBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },
  timeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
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
  hallStatusBox: {
    marginTop: 12,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  hallStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  hallStatusText: {
    fontSize: 12,
    fontWeight: "700",
    flex: 1,
    lineHeight: 17,
  },
  busyActionsWrap: {
    marginTop: 12,
    gap: 8,
  },
  takeawayAccentBtn: {
    backgroundColor: PALETTE.caramel,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  takeawayAccentText: {
    color: "#FAF6F0",
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryHallBtn: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryHallText: {
    fontSize: 13,
    fontWeight: "600",
  },
  planSubmitBtn: {
    marginTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  planSubmitText: {
    color: "#FAF6F0",
    fontSize: 14,
    fontWeight: "700",
  },
  noBookingCaption: {
    marginTop: 8,
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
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
  myVisitTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  myVisitTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  miniFormatPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  miniFormatText: {
    fontSize: 11,
    fontWeight: "700",
  },
  myVisitNote: {
    fontSize: 12,
    marginTop: 3,
  },
  deleteVisitBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});
