import { DEFAULT_APP_SETTINGS } from "@/lib/devSandbox";
import type {
  AppSettings,
  AwardStampResult,
  BaristaGuestLookup,
  BaristaProfile,
  BaristaShiftTransaction,
  DevOverviewStats,
  DevResetOptions,
  DevResetResult,
  DevUserRecord,
  Drink,
  DrinkInput,
  GuestTransaction,
  LoyaltyCard,
  OwnerDashboardStats,
  OwnerTransaction,
  RedeemFreeCupResult,
  TeamMember,
  UserProfile,
  UserRole,
} from "@/types/database";

const nowIso = () => new Date().toISOString();

let demoStatsBase = {
  paid_count: 1428,
  paid_kzt: 1911272,
  free_count: 261,
  free_kzt: 318420,
  activeFallback: 2,
  popular_drinks: [
    { drink_name: "Капучино 250 мл", count: 482 },
    { drink_name: "Кофе Латте", count: 365 },
    { drink_name: "Американо 250 мл", count: 312 },
    { drink_name: "Флэт уайт", count: 198 },
    { drink_name: "Раф", count: 141 },
  ],
};

let demoDrinks: Drink[] = [
  { id: "d1", name: "Эспрессо", category: "Горячий кофе", price_kzt: 990, can_earn_stamp: true, can_redeem_free: true, is_active: true, sort_order: 1 },
  { id: "d2", name: "Американо 250 мл", category: "Горячий кофе", price_kzt: 990, can_earn_stamp: true, can_redeem_free: true, is_active: true, sort_order: 2 },
  { id: "d3", name: "Американо 350 мл", category: "Горячий кофе", price_kzt: 1190, can_earn_stamp: true, can_redeem_free: true, is_active: true, sort_order: 3 },
  { id: "d4", name: "Капучино 250 мл", category: "Горячий кофе", price_kzt: 1090, can_earn_stamp: true, can_redeem_free: true, is_active: true, sort_order: 4 },
  { id: "d5", name: "Капучино 350 мл", category: "Горячий кофе", price_kzt: 1390, can_earn_stamp: true, can_redeem_free: true, is_active: true, sort_order: 5 },
  { id: "d6", name: "Флэт уайт", category: "Горячий кофе", price_kzt: 1190, can_earn_stamp: true, can_redeem_free: true, is_active: true, sort_order: 6 },
  { id: "d7", name: "Кофе Латте", category: "Горячий кофе", price_kzt: 1390, can_earn_stamp: true, can_redeem_free: true, is_active: true, sort_order: 7 },
  { id: "d8", name: "Мокко", category: "Горячий кофе", price_kzt: 1390, can_earn_stamp: true, can_redeem_free: false, is_active: true, sort_order: 8 },
  { id: "d9", name: "Раф", category: "Горячий кофе", price_kzt: 1390, can_earn_stamp: true, can_redeem_free: false, is_active: true, sort_order: 9 },
  { id: "d10", name: "Лактозсыз сүтті кофе", category: "Горячий кофе", price_kzt: 1890, can_earn_stamp: true, can_redeem_free: false, is_active: true, sort_order: 10 },
  { id: "d11", name: "V60 (Альтернативное кофе)", category: "Альтернатива", price_kzt: 1890, can_earn_stamp: true, can_redeem_free: false, is_active: true, sort_order: 11 },
  { id: "d12", name: "Aero press (Альтернативное кофе)", category: "Альтернатива", price_kzt: 1890, can_earn_stamp: true, can_redeem_free: false, is_active: true, sort_order: 12 },
  { id: "d13", name: "Ыстық шоколад", category: "Горячие напитки", price_kzt: 1090, can_earn_stamp: false, can_redeem_free: false, is_active: true, sort_order: 20 },
  { id: "d14", name: "Ыстық Какао", category: "Горячие напитки", price_kzt: 1390, can_earn_stamp: false, can_redeem_free: false, is_active: true, sort_order: 21 },
  { id: "d15", name: "Мохито", category: "Салқын сусындар", price_kzt: 1290, can_earn_stamp: false, can_redeem_free: false, is_active: true, sort_order: 30 },
  { id: "d16", name: "Салқын шәй", category: "Салқын сусындар", price_kzt: 1190, can_earn_stamp: false, can_redeem_free: false, is_active: true, sort_order: 31 },
  { id: "d17", name: "Салқын латте", category: "Салқын сусындар", price_kzt: 1490, can_earn_stamp: false, can_redeem_free: false, is_active: true, sort_order: 32 },
  { id: "d18", name: "Эспрессо тоник", category: "Салқын сусындар", price_kzt: 1490, can_earn_stamp: false, can_redeem_free: false, is_active: true, sort_order: 33 },
  { id: "d19", name: "Cherry coffee", category: "Салқын сусындар", price_kzt: 1590, can_earn_stamp: false, can_redeem_free: false, is_active: true, sort_order: 34 },
  { id: "d20", name: "Orange coffee", category: "Салқын сусындар", price_kzt: 1590, can_earn_stamp: false, can_redeem_free: false, is_active: true, sort_order: 35 },
  { id: "d21", name: "Матча", category: "Салқын сусындар", price_kzt: 1590, can_earn_stamp: false, can_redeem_free: false, is_active: true, sort_order: 36 },
  { id: "d22", name: "Лимонадттар", category: "Лимонадттар", price_kzt: 1290, can_earn_stamp: false, can_redeem_free: false, is_active: true, sort_order: 40 },
  { id: "d23", name: "Сүтті коктейльдер", category: "Сүтті коктейльдер", price_kzt: 1490, can_earn_stamp: false, can_redeem_free: false, is_active: true, sort_order: 50 },
  { id: "d24", name: "Смузи", category: "Смузи", price_kzt: 1590, can_earn_stamp: false, can_redeem_free: false, is_active: true, sort_order: 60 },
  { id: "d25", name: "Чай", category: "Чай", price_kzt: 990, can_earn_stamp: false, can_redeem_free: false, is_active: true, sort_order: 70 },
];

let demoBaristas: BaristaProfile[] = [
  { id: "b1", display_name: "Алия", user_id: null, is_active: true },
  { id: "b2", display_name: "Данияр", user_id: null, is_active: true },
  { id: "b3", display_name: "Айдана", user_id: null, is_active: true },
];

let demoSettings: AppSettings = { ...DEFAULT_APP_SETTINGS };

let demoCard: LoyaltyCard = {
  id: "demo-card-1",
  user_id: "demo-guest",
  card_code: "QC-8492",
  stamps: 4,
  free_cups: 1,
  total_stamps_earned: 9,
  total_free_redeemed: 1,
  created_at: nowIso(),
  updated_at: nowIso(),
};

let demoSandboxGuestName = "Айдос";

let demoTransactions: GuestTransaction[] = [
  {
    id: "tx-1",
    card_id: "demo-card-1",
    guest_user_id: "demo-guest",
    drink_id: "d7",
    drink_name: "Кофе Латте",
    price_kzt: 1390,
    type: "paid",
    barista_name: "Данияр",
    stamps_after: 4,
    free_cups_after: 1,
    triggered_free_cup: false,
    is_reverted: false,
    reverted_at: null,
    created_at: new Date(Date.now() - 25 * 60_000).toISOString(),
  },
  {
    id: "tx-2",
    card_id: "demo-card-1",
    guest_user_id: "demo-guest",
    drink_id: "d4",
    drink_name: "Капучино 250 мл",
    price_kzt: 1090,
    type: "free_redeem",
    barista_name: "Алия",
    stamps_after: 3,
    free_cups_after: 0,
    triggered_free_cup: false,
    is_reverted: false,
    reverted_at: null,
    created_at: new Date(Date.now() - 3 * 3600_000).toISOString(),
  },
];

let demoTeam: TeamMember[] = [
  { id: "demo-owner", email: "owner@qazbeks.coffee", full_name: "Казбек (Владелец)", role: "owner", created_at: nowIso() },
  { id: "demo-barista-1", email: "daniyar@qazbeks.coffee", full_name: "Данияр", role: "barista", created_at: nowIso() },
  { id: "demo-barista-2", email: "aliya@qazbeks.coffee", full_name: "Алия", role: "barista", created_at: nowIso() },
];

let demoUsers: DevUserRecord[] = [
  {
    id: "demo-developer",
    email: "dev@qazbeks.coffee",
    full_name: "Разработчик",
    phone: "+7 777 100 00 01",
    role: "developer",
    onboarding_completed: true,
    created_at: new Date(Date.now() - 40 * 86400_000).toISOString(),
    card_id: "demo-card-dev",
    card_code: "QC-0001",
    stamps: 0,
    free_cups: 0,
    total_stamps_earned: 0,
    total_free_redeemed: 0,
  },
  {
    id: "demo-owner",
    email: "owner@qazbeks.coffee",
    full_name: "Казбек (Владелец)",
    phone: "+7 701 555 01 01",
    role: "owner",
    onboarding_completed: true,
    created_at: new Date(Date.now() - 35 * 86400_000).toISOString(),
    card_id: "demo-card-owner",
    card_code: "QC-1001",
    stamps: 2,
    free_cups: 0,
    total_stamps_earned: 7,
    total_free_redeemed: 1,
  },
  {
    id: "demo-barista-1",
    email: "daniyar@qazbeks.coffee",
    full_name: "Данияр",
    phone: "+7 702 333 22 11",
    role: "barista",
    onboarding_completed: true,
    created_at: new Date(Date.now() - 25 * 86400_000).toISOString(),
    card_id: "demo-card-b1",
    card_code: "QC-2044",
    stamps: 1,
    free_cups: 0,
    total_stamps_earned: 1,
    total_free_redeemed: 0,
  },
  {
    id: "demo-barista-2",
    email: "aliya@qazbeks.coffee",
    full_name: "Алия",
    phone: "+7 705 444 33 22",
    role: "barista",
    onboarding_completed: true,
    created_at: new Date(Date.now() - 20 * 86400_000).toISOString(),
    card_id: "demo-card-b2",
    card_code: "QC-2099",
    stamps: 0,
    free_cups: 0,
    total_stamps_earned: 0,
    total_free_redeemed: 0,
  },
  {
    id: "demo-guest",
    email: "aidos@gmail.com",
    full_name: "Айдос",
    phone: "+7 701 000 84 92",
    role: "guest",
    onboarding_completed: true,
    created_at: new Date(Date.now() - 10 * 86400_000).toISOString(),
    card_id: "demo-card-1",
    card_code: "QC-8492",
    stamps: 4,
    free_cups: 1,
    total_stamps_earned: 9,
    total_free_redeemed: 1,
  },
  {
    id: "demo-guest-2",
    email: "madina@gmail.com",
    full_name: "Мадина",
    phone: "+7 707 812 45 90",
    role: "guest",
    onboarding_completed: true,
    created_at: new Date(Date.now() - 3 * 86400_000).toISOString(),
    card_id: "demo-card-2",
    card_code: "QC-4157",
    stamps: 2,
    free_cups: 0,
    total_stamps_earned: 2,
    total_free_redeemed: 0,
  },
  {
    id: "demo-guest-3",
    email: "arman@gmail.com",
    full_name: "Арман",
    phone: "+7 747 901 18 33",
    role: "guest",
    onboarding_completed: false,
    created_at: nowIso(),
    card_id: "demo-card-3",
    card_code: "QC-7310",
    stamps: 0,
    free_cups: 0,
    total_stamps_earned: 0,
    total_free_redeemed: 0,
  },
];

export function createDemoProfile(role: UserRole): UserProfile {
  const names: Record<UserRole, string> = {
    guest: "Айдос",
    barista: "Данияр",
    owner: "Казбек",
    developer: "Разработчик",
  };
  return {
    id: `demo-${role}`,
    email: `${role}@qazbeks.coffee`,
    full_name: names[role],
    phone: "+7 701 000 84 92",
    role,
    onboarding_completed: true,
    created_at: nowIso(),
    updated_at: nowIso(),
  };
}

export const demoApi = {
  syncSandboxCard: (
    stamps: number,
    freeCups: number,
    cardCode: string,
    guestName: string
  ) => {
    demoCard = {
      ...demoCard,
      stamps: Math.max(0, Math.min(5, stamps)),
      free_cups: Math.max(0, freeCups),
      card_code: cardCode.trim() || "QC-8492",
      updated_at: nowIso(),
    };
    demoSandboxGuestName = guestName.trim() || "Айдос";
  },
  getCard: async (): Promise<LoyaltyCard> => ({ ...demoCard }),
  getDrinks: async (): Promise<Drink[]> =>
    demoDrinks
      .filter((d) => d.is_active)
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)),
  getAllDrinks: async (): Promise<Drink[]> =>
    [...demoDrinks].sort(
      (a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)
    ),
  getGuestTransactions: async (): Promise<GuestTransaction[]> => [...demoTransactions],
  getBaristaProfiles: async (): Promise<BaristaProfile[]> => [...demoBaristas],
  lookupGuest: async (cardCode: string): Promise<BaristaGuestLookup | null> => {
    const clean = cardCode.toUpperCase();
    const matchedUser = demoUsers.find(
      (u) => u.card_code && clean.includes(u.card_code.toUpperCase())
    );
    if (matchedUser && matchedUser.id !== "demo-guest") {
      return {
        card_id: matchedUser.card_id ?? `card-${matchedUser.id}`,
        card_code: matchedUser.card_code ?? "QC-0000",
        guest_name: matchedUser.full_name ?? "Гость",
        stamps: matchedUser.stamps,
        free_cups: matchedUser.free_cups,
        stamps_today: 0,
      };
    }
    if (!clean.includes("8492") && !clean.startsWith("QC-")) return null;
    const todayCount = demoTransactions.filter((t) => t.type === "paid" && !t.is_reverted).length;
    return {
      card_id: demoCard.id,
      card_code: demoCard.card_code,
      guest_name: demoSandboxGuestName,
      stamps: demoCard.stamps,
      free_cups: demoCard.free_cups,
      stamps_today: Math.min(todayCount, demoSettings.daily_stamp_limit),
    };
  },
  awardStamp: async (_cardCode: string, drinkId: string, baristaName: string): Promise<AwardStampResult> => {
    const drink = demoDrinks.find((d) => d.id === drinkId && d.is_active);
    if (!drink || !drink.can_earn_stamp) {
      throw new Error("Этот напиток не участвует в начислении штампов 5+1");
    }
    const triggered = demoCard.stamps + 1 >= 5;
    demoCard = {
      ...demoCard,
      stamps: triggered ? 0 : demoCard.stamps + 1,
      free_cups: triggered ? demoCard.free_cups + 1 : demoCard.free_cups,
      total_stamps_earned: demoCard.total_stamps_earned + 1,
      updated_at: nowIso(),
    };
    const txId = `tx-${Date.now()}`;
    demoTransactions.unshift({
      id: txId,
      card_id: demoCard.id,
      guest_user_id: demoCard.user_id,
      drink_id: drink.id,
      drink_name: drink.name,
      price_kzt: drink.price_kzt,
      type: "paid",
      barista_name: baristaName,
      stamps_after: demoCard.stamps,
      free_cups_after: demoCard.free_cups,
      triggered_free_cup: triggered,
      is_reverted: false,
      reverted_at: null,
      created_at: nowIso(),
    });
    return {
      transaction_id: txId,
      card_code: demoCard.card_code,
      guest_name: demoSandboxGuestName,
      drink_name: drink.name,
      stamps: demoCard.stamps,
      free_cups: demoCard.free_cups,
      triggered_free_cup: triggered,
      stamps_today: 1,
    };
  },
  redeemFreeCup: async (_cardCode: string, drinkId: string, baristaName: string): Promise<RedeemFreeCupResult> => {
    const drink = demoDrinks.find((d) => d.id === drinkId && d.is_active);
    if (demoCard.free_cups <= 0) throw new Error("У гостя нет доступных бесплатных чашек");
    if (!drink || !drink.can_redeem_free) {
      throw new Error("Этот напиток нельзя выдать как 6-ю бесплатную чашку");
    }
    demoCard = {
      ...demoCard,
      free_cups: demoCard.free_cups - 1,
      total_free_redeemed: demoCard.total_free_redeemed + 1,
      updated_at: nowIso(),
    };
    const txId = `tx-${Date.now()}`;
    demoTransactions.unshift({
      id: txId,
      card_id: demoCard.id,
      guest_user_id: demoCard.user_id,
      drink_id: drink.id,
      drink_name: drink.name,
      price_kzt: drink.price_kzt,
      type: "free_redeem",
      barista_name: baristaName,
      stamps_after: demoCard.stamps,
      free_cups_after: demoCard.free_cups,
      triggered_free_cup: false,
      is_reverted: false,
      reverted_at: null,
      created_at: nowIso(),
    });
    return {
      transaction_id: txId,
      card_code: demoCard.card_code,
      guest_name: demoSandboxGuestName,
      drink_name: drink.name,
      stamps: demoCard.stamps,
      free_cups: demoCard.free_cups,
    };
  },
  undoLastTransaction: async (txId: string) => {
    const tx = demoTransactions.find((t) => t.id === txId);
    if (!tx || tx.is_reverted) throw new Error("Операция уже отменена");
    tx.is_reverted = true;
    tx.reverted_at = nowIso();
    if (tx.type === "paid") {
      if (tx.triggered_free_cup) {
        demoCard.stamps = 4;
        demoCard.free_cups = Math.max(0, demoCard.free_cups - 1);
      } else {
        demoCard.stamps = Math.max(0, demoCard.stamps - 1);
      }
    } else {
      demoCard.free_cups += 1;
    }
    return {
      transaction_id: txId,
      card_code: demoCard.card_code,
      stamps: demoCard.stamps,
      free_cups: demoCard.free_cups,
      reverted: true,
    };
  },
  getBaristaShift: async (): Promise<BaristaShiftTransaction[]> =>
    demoTransactions.map((t) => ({
      id: t.id,
      created_at: t.created_at,
      card_code: demoCard.card_code,
      guest_name: demoSandboxGuestName,
      drink_name: t.drink_name,
      type: t.type,
      barista_name: t.barista_name,
      is_reverted: t.is_reverted,
    })),
  getOwnerStats: async (): Promise<OwnerDashboardStats> => {
    const activeTxs = demoTransactions.filter((t) => !t.is_reverted);
    const paidTxs = activeTxs.filter((t) => t.type === "paid");
    const freeTxs = activeTxs.filter((t) => t.type === "free_redeem");
    const paidCount = demoStatsBase.paid_count + paidTxs.length;
    const paidKzt =
      demoStatsBase.paid_kzt + paidTxs.reduce((s, t) => s + t.price_kzt, 0);
    const freeCount = demoStatsBase.free_count + freeTxs.length;
    const freeKzt =
      demoStatsBase.free_kzt + freeTxs.reduce((s, t) => s + t.price_kzt, 0);
    const pendingCoupons = demoUsers.reduce((s, u) => s + u.free_cups, 0);
    const giftShare =
      paidCount + freeCount > 0
        ? Math.round((freeCount / (paidCount + freeCount)) * 1000) / 10
        : 0;
    return {
      paid_count: paidCount,
      paid_kzt: paidKzt,
      free_count: freeCount,
      free_kzt: freeKzt,
      pending_coupons: pendingCoupons,
      gift_share_percent: giftShare,
      popular_drinks: [...demoStatsBase.popular_drinks],
    };
  },
  getOwnerTransactions: async (): Promise<OwnerTransaction[]> =>
    demoTransactions.map((t) => ({
      id: t.id,
      created_at: t.created_at,
      card_code: demoCard.card_code,
      guest_name: demoSandboxGuestName,
      drink_name: t.drink_name,
      price_kzt: t.price_kzt,
      type: t.type,
      barista_name: t.barista_name,
      is_reverted: t.is_reverted,
    })),
  createDrink: async (input: DrinkInput): Promise<Drink> => {
    const cleanName = input.name.trim();
    if (!cleanName) throw new Error("Введите название напитка");
    if (
      demoDrinks.some(
        (d) => d.name.toLowerCase() === cleanName.toLowerCase()
      )
    ) {
      throw new Error("Напиток с таким названием уже существует");
    }
    const created: Drink = {
      id: `d-${Date.now()}`,
      name: cleanName,
      category: input.category.trim() || "Горячий кофе",
      price_kzt: Math.max(0, Math.round(input.price_kzt)),
      can_earn_stamp: Boolean(input.can_earn_stamp),
      can_redeem_free: Boolean(input.can_redeem_free),
      is_active: input.is_active ?? true,
      sort_order: input.sort_order ?? 100,
    };
    demoDrinks.push(created);
    return created;
  },
  updateDrink: async (
    id: string,
    patch: Partial<
      Pick<
        Drink,
        | "name"
        | "category"
        | "price_kzt"
        | "can_earn_stamp"
        | "can_redeem_free"
        | "is_active"
        | "sort_order"
      >
    >
  ): Promise<Drink> => {
    if (patch.name !== undefined) {
      const cleanName = patch.name.trim();
      if (!cleanName) throw new Error("Введите название напитка");
      if (
        demoDrinks.some(
          (d) => d.id !== id && d.name.toLowerCase() === cleanName.toLowerCase()
        )
      ) {
        throw new Error("Напиток с таким названием уже существует");
      }
      patch = { ...patch, name: cleanName };
    }
    demoDrinks = demoDrinks.map((d) => (d.id === id ? { ...d, ...patch } : d));
    const found = demoDrinks.find((d) => d.id === id);
    if (!found) throw new Error("Напиток не найден");
    return found;
  },
  deleteDrink: async (id: string): Promise<void> => {
    demoDrinks = demoDrinks.filter((d) => d.id !== id);
  },
  listTeam: async (): Promise<TeamMember[]> => [...demoTeam],
  setRoleByEmail: async (email: string, role: "guest" | "barista") => {
    if (role === "barista") {
      if (!demoTeam.some((m) => m.email === email)) {
        demoTeam.push({
          id: `demo-${Date.now()}`,
          email,
          full_name: email.split("@")[0],
          role: "barista",
          created_at: nowIso(),
        });
      }
    } else {
      demoTeam = demoTeam.filter((m) => m.email !== email);
    }
  },
  addBaristaProfile: async (displayName: string) => {
    demoBaristas.push({
      id: `b-${Date.now()}`,
      display_name: displayName.trim(),
      user_id: null,
      is_active: true,
    });
  },
  removeBaristaProfile: async (id: string) => {
    demoBaristas = demoBaristas.filter((b) => b.id !== id);
  },
  getAppSettings: async (): Promise<AppSettings> => ({ ...demoSettings }),
  updateAppSettings: async (
    patch: Partial<Omit<AppSettings, "id" | "updated_at">>
  ): Promise<AppSettings> => {
    demoSettings = {
      ...demoSettings,
      ...patch,
      updated_at: nowIso(),
    };
    return { ...demoSettings };
  },
  getDevOverviewStats: async (): Promise<DevOverviewStats> => {
    const now = Date.now();
    const todayStr = new Date().toISOString().slice(0, 10);
    const activeTxs = demoTransactions.filter((t) => !t.is_reverted);
    const paidTxs = activeTxs.filter((t) => t.type === "paid");
    const freeTxs = activeTxs.filter((t) => t.type === "free_redeem");

    const popularDrinks =
      demoStatsBase.popular_drinks.length > 0
        ? [...demoStatsBase.popular_drinks]
        : Array.from(
            activeTxs.reduce((acc, t) => {
              acc.set(t.drink_name, (acc.get(t.drink_name) ?? 0) + 1);
              return acc;
            }, new Map<string, number>())
          )
            .map(([drink_name, count]) => ({ drink_name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 6);

    return {
      total_users: demoUsers.length,
      guests_count: demoUsers.filter((u) => u.role === "guest").length,
      baristas_count: demoUsers.filter((u) => u.role === "barista").length,
      owners_count: demoUsers.filter((u) => u.role === "owner").length,
      developers_count: demoUsers.filter((u) => u.role === "developer").length,
      onboarded_guests_count: demoUsers.filter(
        (u) => u.role === "guest" && u.onboarding_completed
      ).length,
      active_guests_total:
        new Set(activeTxs.map((t) => t.guest_user_id)).size ||
        demoStatsBase.activeFallback,
      active_guests_7d:
        new Set(
          activeTxs
            .filter((t) => now - new Date(t.created_at).getTime() <= 7 * 86400_000)
            .map((t) => t.guest_user_id)
        ).size || demoStatsBase.activeFallback,
      active_guests_30d:
        new Set(
          activeTxs
            .filter((t) => now - new Date(t.created_at).getTime() <= 30 * 86400_000)
            .map((t) => t.guest_user_id)
        ).size || demoStatsBase.activeFallback,
      new_users_today: demoUsers.filter((u) => u.created_at.slice(0, 10) === todayStr).length,
      new_users_7d: demoUsers.filter(
        (u) => now - new Date(u.created_at).getTime() <= 7 * 86400_000
      ).length,
      new_users_30d: demoUsers.filter(
        (u) => now - new Date(u.created_at).getTime() <= 30 * 86400_000
      ).length,
      total_drinks: demoDrinks.length,
      active_drinks: demoDrinks.filter((d) => d.is_active).length,
      eligible_drinks: demoDrinks.filter((d) => d.is_active && d.can_earn_stamp).length,
      paid_count: demoStatsBase.paid_count + paidTxs.length,
      paid_kzt:
        demoStatsBase.paid_kzt + paidTxs.reduce((s, t) => s + t.price_kzt, 0),
      free_count: demoStatsBase.free_count + freeTxs.length,
      free_kzt:
        demoStatsBase.free_kzt + freeTxs.reduce((s, t) => s + t.price_kzt, 0),
      pending_coupons: demoUsers.reduce((s, u) => s + u.free_cups, 0),
      total_stamps_on_cards: demoUsers.reduce((s, u) => s + u.stamps, 0),
      popular_drinks: popularDrinks,
    };
  },
  listDevUsers: async (
    search?: string,
    role?: UserRole | "all"
  ): Promise<DevUserRecord[]> => {
    const q = (search ?? "").trim().toLowerCase();
    return demoUsers
      .filter((u) => (!role || role === "all" ? true : u.role === role))
      .filter((u) => {
        if (!q) return true;
        return (
          (u.full_name ?? "").toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.phone ?? "").toLowerCase().includes(q) ||
          (u.card_code ?? "").toLowerCase().includes(q)
        );
      });
  },
  devUpdateUserRole: async (
    userId: string,
    role: Exclude<UserRole, "developer">
  ): Promise<void> => {
    if (userId === "demo-developer") {
      throw new Error("Нельзя изменить собственную роль разработчика");
    }
    demoUsers = demoUsers.map((u) =>
      u.id === userId ? { ...u, role } : u
    );
  },
  devUpdateGuestCard: async (
    userId: string,
    stamps: number,
    freeCups: number
  ): Promise<LoyaltyCard> => {
    const clampedStamps = Math.max(0, Math.min(5, Math.round(stamps)));
    const clampedFree = Math.max(0, Math.round(freeCups));
    demoUsers = demoUsers.map((u) =>
      u.id === userId
        ? { ...u, stamps: clampedStamps, free_cups: clampedFree }
        : u
    );
    if (userId === "demo-guest") {
      demoCard = {
        ...demoCard,
        stamps: clampedStamps,
        free_cups: clampedFree,
        updated_at: nowIso(),
      };
    }
    const target = demoUsers.find((u) => u.id === userId);
    return {
      id: target?.card_id ?? `card-${userId}`,
      user_id: userId,
      card_code: target?.card_code ?? "QC-0000",
      stamps: clampedStamps,
      free_cups: clampedFree,
      total_stamps_earned: target?.total_stamps_earned ?? clampedStamps,
      total_free_redeemed: target?.total_free_redeemed ?? 0,
      created_at: target?.created_at ?? nowIso(),
      updated_at: nowIso(),
    };
  },
  devGetGuestCard: async (userId: string): Promise<LoyaltyCard> => {
    const target = demoUsers.find((u) => u.id === userId);
    if (!target) return { ...demoCard };
    return {
      id: target.card_id ?? `card-${target.id}`,
      user_id: target.id,
      card_code: target.card_code ?? "QC-0000",
      stamps: target.stamps,
      free_cups: target.free_cups,
      total_stamps_earned: target.total_stamps_earned,
      total_free_redeemed: target.total_free_redeemed,
      created_at: target.created_at,
      updated_at: nowIso(),
    };
  },
  devGetGuestTransactions: async (
    userId: string
  ): Promise<GuestTransaction[]> => {
    return demoTransactions.filter((t) => t.guest_user_id === userId);
  },
  devResetLoyaltyData: async (
    options: DevResetOptions
  ): Promise<DevResetResult> => {
    if (
      !options.resetTransactions &&
      !options.resetFreeCups &&
      !options.resetStamps
    ) {
      throw new Error("Выберите хотя бы один пункт для аннулирования");
    }

    let deletedTransactions = 0;
    if (options.resetTransactions) {
      deletedTransactions = demoTransactions.length;
      demoTransactions = [];
      demoStatsBase = {
        paid_count: 0,
        paid_kzt: 0,
        free_count: 0,
        free_kzt: 0,
        activeFallback: 0,
        popular_drinks: [],
      };
      demoCard = {
        ...demoCard,
        total_stamps_earned: 0,
        total_free_redeemed: 0,
        updated_at: nowIso(),
      };
    }

    if (options.resetFreeCups) {
      demoCard = { ...demoCard, free_cups: 0, updated_at: nowIso() };
    }
    if (options.resetStamps) {
      demoCard = { ...demoCard, stamps: 0, updated_at: nowIso() };
    }

    demoUsers = demoUsers.map((u) => ({
      ...u,
      free_cups: options.resetFreeCups ? 0 : u.free_cups,
      stamps: options.resetStamps ? 0 : u.stamps,
      total_stamps_earned: options.resetTransactions ? 0 : u.total_stamps_earned,
      total_free_redeemed: options.resetTransactions ? 0 : u.total_free_redeemed,
    }));

    return {
      deleted_transactions: deletedTransactions,
      updated_cards: demoUsers.length,
      reset_transactions: options.resetTransactions,
      reset_free_cups: options.resetFreeCups,
      reset_stamps: options.resetStamps,
    };
  },
};
