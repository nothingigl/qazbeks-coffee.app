import { PALETTE } from "@/constants/theme";
import { translate, type AppLanguage } from "@/i18n/translations";
import type { CafeEventBadge, VisitFormat } from "@/types/database";

const WEEKDAYS_SHORT: Record<AppLanguage, string[]> = {
  kz: ["Жс", "Дс", "Сс", "Ср", "Бс", "Жм", "Сб"],
  ru: ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

const MONTHS_SHORT: Record<AppLanguage, string[]> = {
  kz: [
    "қаң",
    "ақп",
    "нау",
    "сәу",
    "мам",
    "мау",
    "шіл",
    "там",
    "қыр",
    "қаз",
    "қар",
    "жел",
  ],
  ru: [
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
  ],
  en: [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ],
};

const MONTHS_FULL: Record<AppLanguage, string[]> = {
  kz: [
    "қаңтар",
    "ақпан",
    "наурыз",
    "сәуір",
    "мамыр",
    "маусым",
    "шілде",
    "тамыз",
    "қыркүйек",
    "қазан",
    "қараша",
    "желтоқсан",
  ],
  ru: [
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
  ],
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
};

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

export function getUpcomingDays(
  count = 14,
  lang: AppLanguage = "kz"
): CalendarDayItem[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const items: CalendarDayItem[] = [];
  const weekdays = WEEKDAYS_SHORT[lang] ?? WEEKDAYS_SHORT.kz;
  const months = MONTHS_SHORT[lang] ?? MONTHS_SHORT.kz;

  for (let i = 0; i < count; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    items.push({
      dateStr: formatLocalYmd(d),
      weekdayShort: weekdays[d.getDay()],
      dayNum: d.getDate(),
      monthShort: months[d.getMonth()],
      isToday: i === 0,
      isTomorrow: i === 1,
    });
  }

  return items;
}

export function formatDateLocalized(
  ymd: string,
  lang: AppLanguage = "kz"
): string {
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return ymd;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const todayStr = getTodayDateStr();
  const tomorrowStr = addDaysToYmd(todayStr, 1);

  const months = MONTHS_FULL[lang] ?? MONTHS_FULL.kz;
  const weekdays = WEEKDAYS_SHORT[lang] ?? WEEKDAYS_SHORT.kz;
  const dayMonth =
    lang === "en"
      ? `${months[d.getMonth()]} ${d.getDate()}`
      : `${d.getDate()} ${months[d.getMonth()]}`;

  if (ymd === todayStr) return `${translate(lang, "common.today")}, ${dayMonth}`;
  if (ymd === tomorrowStr)
    return `${translate(lang, "common.tomorrow")}, ${dayMonth}`;
  return `${weekdays[d.getDay()]}, ${dayMonth}`;
}

export function formatShortDateLocalized(
  ymd: string,
  lang: AppLanguage = "kz"
): string {
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return ymd;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const months = MONTHS_SHORT[lang] ?? MONTHS_SHORT.kz;
  return lang === "en"
    ? `${months[d.getMonth()]} ${d.getDate()}`
    : `${d.getDate()} ${months[d.getMonth()]}`;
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

export function formatGuestCount(
  count: number,
  lang: AppLanguage = "kz"
): string {
  if (lang === "kz") return `${count} қонақ`;
  if (lang === "en") return count === 1 ? "1 guest" : `${count} guests`;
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

export const EVENT_BADGE_KEYS: CafeEventBadge[] = [
  "event",
  "promo",
  "holiday",
  "notice",
];

export function getEventBadgeStyle(
  badge: CafeEventBadge,
  isDark: boolean,
  lang: AppLanguage = "kz"
): { label: string; bg: string; text: string; dot: string } {
  switch (badge) {
    case "promo":
      return {
        label: translate(lang, "badge.promo"),
        bg: isDark ? "rgba(61, 139, 104, 0.22)" : "rgba(45, 106, 79, 0.13)",
        text: isDark ? "#7ED4AD" : PALETTE.evergreen,
        dot: isDark ? PALETTE.evergreenLight : PALETTE.evergreen,
      };
    case "holiday":
      return {
        label: translate(lang, "badge.holiday"),
        bg: isDark ? "rgba(212, 163, 89, 0.22)" : "rgba(212, 163, 89, 0.18)",
        text: isDark ? "#F0CA86" : "#8A6218",
        dot: PALETTE.gold,
      };
    case "notice":
      return {
        label: translate(lang, "badge.notice"),
        bg: isDark ? "rgba(154, 137, 126, 0.24)" : "rgba(30, 22, 19, 0.08)",
        text: isDark ? "#E5D8C8" : PALETTE.espresso,
        dot: isDark ? "#D5C7BC" : PALETTE.espressoMuted,
      };
    case "event":
    default:
      return {
        label: translate(lang, "badge.event"),
        bg: isDark ? "rgba(224, 154, 100, 0.2)" : "rgba(200, 125, 75, 0.15)",
        text: isDark ? PALETTE.caramelLight : PALETTE.caramel,
        dot: PALETTE.caramel,
      };
  }
}

export const HALL_BUSY_THRESHOLD = 9;

export function getVisitFormatLabel(
  format: VisitFormat | undefined,
  lang: AppLanguage = "kz"
): string {
  return format === "takeaway"
    ? translate(lang, "visits.formatTakeaway")
    : translate(lang, "visits.formatDineIn");
}

export function getHallLoadInfo(
  count: number,
  isDark: boolean,
  lang: AppLanguage = "kz"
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
      label: translate(lang, "visits.hallBusy"),
      bg: isDark ? "rgba(224, 154, 100, 0.2)" : "rgba(200, 125, 75, 0.14)",
      text: isDark ? PALETTE.caramelLight : "#9A572B",
      dot: PALETTE.caramel,
    };
  }
  if (count >= 5) {
    return {
      level: "limited",
      label: translate(lang, "visits.hallLimited"),
      bg: isDark ? "rgba(212, 163, 89, 0.2)" : "rgba(212, 163, 89, 0.18)",
      text: isDark ? "#F0CA86" : "#8A6218",
      dot: PALETTE.gold,
    };
  }
  return {
    level: "free",
    label: translate(lang, "visits.hallFree"),
    bg: isDark ? "rgba(61, 139, 104, 0.22)" : "rgba(45, 106, 79, 0.12)",
    text: isDark ? "#7ED4AD" : PALETTE.evergreen,
    dot: isDark ? PALETTE.evergreenLight : PALETTE.evergreen,
  };
}
