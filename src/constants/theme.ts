export const PALETTE = {
  // 60% Background & air
  oatCream: "#FAF6F0",
  cardWhite: "#FFFFFF",
  divider: "#E5D8C8",

  // 30% Structure & contrast
  espresso: "#1E1613",
  espressoSecondary: "#2B201B",
  espressoMuted: "#6F5E53",
  espressoSubtle: "#9A897E",

  // 10% Accents & rewards
  caramel: "#C87D4B",
  caramelLight: "#E09A64",
  evergreen: "#2D6A4F",
  evergreenSoft: "#E8F4EE",
  danger: "#B83B3B",
  dangerSoft: "#FCEAEA",
  gold: "#D4A359",
} as const;

export interface AppColors {
  isDark: boolean;
  bg: string;
  card: string;
  cardElevated: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentLight: string;
  evergreen: string;
  evergreenSoft: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabActive: string;
  tabInactive: string;
}

export const LIGHT_COLORS: AppColors = {
  isDark: false,
  bg: PALETTE.oatCream,
  card: PALETTE.cardWhite,
  cardElevated: "#F4EDE3",
  border: PALETTE.divider,
  text: PALETTE.espresso,
  textSecondary: "#5A4A42",
  textMuted: "#8C7B70",
  accent: PALETTE.caramel,
  accentLight: PALETTE.caramelLight,
  evergreen: PALETTE.evergreen,
  evergreenSoft: PALETTE.evergreenSoft,
  tabBarBg: PALETTE.cardWhite,
  tabBarBorder: PALETTE.divider,
  tabActive: PALETTE.espresso,
  tabInactive: "#9A897E",
};

export const DARK_COLORS: AppColors = {
  isDark: true,
  bg: PALETTE.espresso,
  card: PALETTE.espressoSecondary,
  cardElevated: "#382A24",
  border: "#3D2F28",
  text: "#FAF6F0",
  textSecondary: "#D5C7BC",
  textMuted: "#9A897E",
  accent: PALETTE.caramel,
  accentLight: PALETTE.caramelLight,
  evergreen: PALETTE.evergreen,
  evergreenSoft: "#1B3B2D",
  tabBarBg: PALETTE.espresso,
  tabBarBorder: "#332620",
  tabActive: PALETTE.caramelLight,
  tabInactive: "#8A796F",
};

export function formatKzt(amount: number): string {
  return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} ₸`;
}

export function formatTimeAlmaty(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function formatDateTimeAlmaty(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}
