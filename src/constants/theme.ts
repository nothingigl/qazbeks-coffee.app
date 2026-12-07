export const PALETTE = {
  // Light 60% Background & air
  oatCream: "#FAF6F0",
  cardWhite: "#FFFFFF",
  divider: "#E5D8C8",

  // 30% Structure & contrast
  espresso: "#1E1613",
  espressoDeep: "#140F0D",
  espressoCardDark: "#231A16",
  espressoSecondary: "#2B201B",
  espressoMuted: "#6F5E53",
  espressoSubtle: "#9A897E",

  // 10% Accents & rewards
  caramel: "#C87D4B",
  caramelLight: "#E09A64",
  evergreen: "#2D6A4F",
  evergreenLight: "#3D8B68",
  evergreenSoft: "#E8F4EE",
  danger: "#B83B3B",
  dangerSoft: "#FCEAEA",
  gold: "#D4A359",
} as const;

export interface AppColors {
  isDark: boolean;
  bg: string;
  outerBg: string;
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
  danger: string;
  dangerSoft: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabActive: string;
  tabInactive: string;
}

// Strict 60 / 30 / 10 Light Theme
export const LIGHT_COLORS: AppColors = {
  isDark: false,
  bg: PALETTE.oatCream, // 60% Oat Cream
  outerBg: "#EFE7DC",
  card: PALETTE.cardWhite,
  cardElevated: "#F4EDE3",
  border: PALETTE.divider,
  text: PALETTE.espresso, // 30% Espresso
  textSecondary: "#5A4A42",
  textMuted: "#8C7B70",
  accent: PALETTE.caramel, // 10% Caramel
  accentLight: PALETTE.caramelLight,
  evergreen: PALETTE.evergreen, // 10% Pine
  evergreenSoft: PALETTE.evergreenSoft,
  danger: PALETTE.danger,
  dangerSoft: PALETTE.dangerSoft,
  tabBarBg: PALETTE.cardWhite,
  tabBarBorder: PALETTE.divider,
  tabActive: PALETTE.espresso,
  tabInactive: "#9A897E",
};

// Strict 60 / 30 / 10 Dark Theme
export const DARK_COLORS: AppColors = {
  isDark: true,
  bg: PALETTE.espressoDeep, // 60% Deep Espresso #140F0D
  outerBg: "#0C0908",
  card: PALETTE.espressoCardDark, // 30% Cards #231A16
  cardElevated: "#2E221D",
  border: "#3A2C25",
  text: PALETTE.oatCream, // Light text #FAF6F0
  textSecondary: "#D5C7BC",
  textMuted: "#9A897E",
  accent: PALETTE.caramelLight, // 10% Caramel #E09A64
  accentLight: PALETTE.caramelLight,
  evergreen: PALETTE.evergreenLight, // 10% Pine #3D8B68
  evergreenSoft: "#1B3B2D",
  danger: "#E06C6C",
  dangerSoft: "#3B1E1E",
  tabBarBg: PALETTE.espressoDeep,
  tabBarBorder: "#2E221D",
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
