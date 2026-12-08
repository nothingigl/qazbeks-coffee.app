import { PALETTE } from "@/constants/theme";
import type { CafeEventBadge } from "@/types/database";

const WEEKDAYS_SHORT = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const MONTHS_SHORT = [
  "янв",
  "фев",
  "мар",
  "апр",
  "май",
  "июн",
  "июл",
  "авг",
  "сен",
  "окт",
  "ноя",
  "дек",
];
const MONTHS_GENITIVE = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

export interface CalendarDayItem {
  dateStr: string; // YYYY-MM-DD
  weekdayShort: string;
  dayNum: number;
  monthShort: string;
  isToday: boolean;
  isTomorrow: boolean;
}

export function formatLocalYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getTodayDateStr(): string {
  return formatLocalYmd(new Date());
}

export function addDaysToYmd(baseYmd: string, offsetDays: number): string {
  const parts = baseYmd.split("-").map(Number);
  const d = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  d.setDate(d.getDate() + offsetDays);
  return formatLocalYmd(d);
}

export function getUpcomingDays(count = 14): CalendarDayItem[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const items: CalendarDayItem[] = [];

  for (let i = 0; i < count; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    items.push({
      dateStr: formatLocalYmd(d),
      weekdayShort: WEEKDAYS_SHORT[d.getDay()],
      dayNum: d.getDate(),
      monthShort: MONTHS_SHORT[d.getMonth()],
      isToday: i === 0,
      isTomorrow: i === 1,
    });
  }

  return items;
}

export function formatDateRu(ymd: string): string {
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return ymd;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const todayStr = getTodayDateStr();
  const tomorrowStr = addDaysToYmd(todayStr, 1);

  const dayMonth = `${d.getDate()} ${MONTHS_GENITIVE[d.getMonth()]}`;
  if (ymd === todayStr) return `Сегодня, ${dayMonth}`;
  if (ymd === tomorrowStr) return `Завтра, ${dayMonth}`;
  return `${WEEKDAYS_SHORT[d.getDay()]}, ${dayMonth}`;
}

export function formatShortDateRu(ymd: string): string {
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return ymd;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

export function isValidYmd(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y &&
    dt.getMonth() === m - 1 &&
    dt.getDate() === d
  );
}

export function isValidTimeHHmm(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value.trim());
}

export function pluralizeGuests(count: number): string {
  const abs = Math.abs(count) % 100;
  const n1 = abs % 10;
  if (abs > 10 && abs < 20) return `${count} гостей`;
  if (n1 > 1 && n1 < 5) return `${count} гостя`;
  if (n1 === 1) return `${count} гость`;
  return `${count} гостей`;
}

export const VISIT_TIME_SLOTS = [
  "09:00",
  "10:30",
  "12:00",
  "14:00",
  "16:00",
  "18:00",
  "19:30",
  "21:00",
] as const;

export const EVENT_TIME_PRESETS = [
  "10:00",
  "13:00",
  "16:00",
  "18:00",
  "19:00",
  "20:00",
] as const;

export const EVENT_BADGES: {
  key: CafeEventBadge;
  label: string;
}[] = [
  { key: "event", label: "Событие" },
  { key: "promo", label: "Акция" },
  { key: "holiday", label: "Праздник" },
  { key: "notice", label: "Объявление" },
];

export function getEventBadgeStyle(
  badge: CafeEventBadge,
  isDark: boolean
): { label: string; bg: string; text: string; dot: string } {
  switch (badge) {
    case "promo":
      return {
        label: "Акция",
        bg: isDark ? "rgba(61, 139, 104, 0.22)" : "rgba(45, 106, 79, 0.13)",
        text: isDark ? "#7ED4AD" : PALETTE.evergreen,
        dot: isDark ? PALETTE.evergreenLight : PALETTE.evergreen,
      };
    case "holiday":
      return {
        label: "Праздник",
        bg: isDark ? "rgba(212, 163, 89, 0.22)" : "rgba(212, 163, 89, 0.18)",
        text: isDark ? "#F0CA86" : "#8A6218",
        dot: PALETTE.gold,
      };
    case "notice":
      return {
        label: "Объявление",
        bg: isDark ? "rgba(154, 137, 126, 0.24)" : "rgba(30, 22, 19, 0.08)",
        text: isDark ? "#E5D8C8" : PALETTE.espresso,
        dot: isDark ? "#D5C7BC" : PALETTE.espressoMuted,
      };
    case "event":
    default:
      return {
        label: "Событие",
        bg: isDark ? "rgba(224, 154, 100, 0.2)" : "rgba(200, 125, 75, 0.15)",
        text: isDark ? PALETTE.caramelLight : PALETTE.caramel,
        dot: PALETTE.caramel,
      };
  }
}

export const HALL_BUSY_THRESHOLD = 9;

export const VISIT_FORMAT_LABELS = {
  dine_in: "В зале",
  takeaway: "С собой",
} as const;

export function getHallLoadInfo(
  count: number,
  isDark: boolean
): {
  level: "free" | "limited" | "busy";
  label: string;
  bg: string;
  text: string;
  dot: string;
} {
  if (count >= HALL_BUSY_THRESHOLD) {
    return {
      level: "busy",
      label:
        "В это время ожидается много гостей — лучше с собой или другой час",
      bg: isDark ? "rgba(224, 154, 100, 0.2)" : "rgba(200, 125, 75, 0.14)",
      text: isDark ? PALETTE.caramelLight : "#9A572B",
      dot: PALETTE.caramel,
    };
  }
  if (count >= 5) {
    return {
      level: "limited",
      label: "Осталось пара мест",
      bg: isDark ? "rgba(212, 163, 89, 0.2)" : "rgba(212, 163, 89, 0.18)",
      text: isDark ? "#F0CA86" : "#8A6218",
      dot: PALETTE.gold,
    };
  }
  return {
    level: "free",
    label: "Свободно ☕",
    bg: isDark ? "rgba(61, 139, 104, 0.22)" : "rgba(45, 106, 79, 0.12)",
    text: isDark ? "#7ED4AD" : PALETTE.evergreen,
    dot: isDark ? PALETTE.evergreenLight : PALETTE.evergreen,
  };
}

