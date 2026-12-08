import type {
  AwardStampResult,
  BaristaGuestLookup,
  BaristaProfile,
  BaristaShiftTransaction,
  CafeEvent,
  CafeEventInput,
  Drink,
  GuestTransaction,
  HallLoadSlot,
  LoyaltyCard,
  OwnerDashboardStats,
  OwnerPlannedVisit,
  OwnerTransaction,
  PlannedVisit,
  RedeemFreeCupResult,
  TeamMember,
  UserProfile,
  UserRole,
  VisitFormat,
} from "@/types/database";
import { addDaysToYmd, getTodayDateStr } from "@/lib/calendar";

const nowIso = () => new Date().toISOString();
const todayYmd = () => getTodayDateStr();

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

let demoCafeEvents: CafeEvent[] = [
  {
    id: "evt-1",
    title: "Новогодний каппинг",
    description: "Пробуем три свежих микролота из Эфиопии и Колумбии с нашим шеф-бариста.",
    event_date: addDaysToYmd(todayYmd(), 1),
    event_time: "18:00",
    badge: "holiday",
    created_by: "demo-owner",
    created_at: nowIso(),
  },
  {
    id: "evt-2",
    title: "Счастливые часы на раф и латте",
    description: "К любому рафу или латте — двойной уют и комплимент от бариста.",
    event_date: addDaysToYmd(todayYmd(), 3),
    event_time: "16:00",
    badge: "promo",
    created_by: "demo-owner",
    created_at: nowIso(),
  },
  {
    id: "evt-3",
    title: "Живая музыка (акустика)",
    description: "Вечерний акустический сет в кофейне. Заходите провести вечер за чашкой кофе!",
    event_date: addDaysToYmd(todayYmd(), 5),
    event_time: "19:30",
    badge: "event",
    created_by: "demo-owner",
    created_at: nowIso(),
  },
];

let demoPlannedVisits: (PlannedVisit & { guest_name: string; card_code: string | null })[] = [
  {
    id: "pv-1",
    user_id: "demo-guest",
    visit_date: addDaysToYmd(todayYmd(), 1),
    visit_time: "18:00",
    visit_format: "dine_in",
    note: "Событие: Новогодний каппинг",
    guest_name: "Айдос",
    card_code: "QC-8492",
    created_at: nowIso(),
  },
  {
    id: "pv-2",
    user_id: "demo-guest-2",
    visit_date: addDaysToYmd(todayYmd(), 1),
    visit_time: "18:00",
    visit_format: "dine_in",
    note: "Событие: Новогодний каппинг",
    guest_name: "Мадина",
    card_code: "QC-3104",
    created_at: nowIso(),
  },
  {
    id: "pv-3",
    user_id: "demo-guest-3",
    visit_date: addDaysToYmd(todayYmd(), 3),
    visit_time: "16:00",
    visit_format: "takeaway",
    note: null,
    guest_name: "Тимур",
    card_code: "QC-5519",
    created_at: nowIso(),
  },
];

export function createDemoProfile(role: UserRole): UserProfile {
  const names: Record<UserRole, string> = {
    guest: "Айдос",
    barista: "Данияр",
    owner: "Казбек",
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
  getCard: async (): Promise<LoyaltyCard> => ({ ...demoCard }),
  getDrinks: async (): Promise<Drink[]> => [...demoDrinks],
  getGuestTransactions: async (): Promise<GuestTransaction[]> => [...demoTransactions],
  getBaristaProfiles: async (): Promise<BaristaProfile[]> => [...demoBaristas],
  lookupGuest: async (cardCode: string): Promise<BaristaGuestLookup | null> => {
    const clean = cardCode.toUpperCase();
    if (!clean.includes("8492") && !clean.startsWith("QC-")) return null;
    const todayCount = demoTransactions.filter((t) => t.type === "paid" && !t.is_reverted).length;
    return {
      card_id: demoCard.id,
      card_code: demoCard.card_code,
      guest_name: "Айдос",
      stamps: demoCard.stamps,
      free_cups: demoCard.free_cups,
      stamps_today: Math.min(todayCount, 3),
    };
  },
  awardStamp: async (_cardCode: string, drinkId: string, baristaName: string): Promise<AwardStampResult> => {
    const drink = demoDrinks.find((d) => d.id === drinkId);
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
      guest_name: "Айдос",
      drink_name: drink.name,
      stamps: demoCard.stamps,
      free_cups: demoCard.free_cups,
      triggered_free_cup: triggered,
      stamps_today: 1,
    };
  },
  redeemFreeCup: async (_cardCode: string, drinkId: string, baristaName: string): Promise<RedeemFreeCupResult> => {
    const drink = demoDrinks.find((d) => d.id === drinkId);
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
      guest_name: "Айдос",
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
      guest_name: "Айдос",
      drink_name: t.drink_name,
      type: t.type,
      barista_name: t.barista_name,
      is_reverted: t.is_reverted,
    })),
  getOwnerStats: async (): Promise<OwnerDashboardStats> => ({
    paid_count: 1428,
    paid_kzt: 1911272,
    free_count: 261,
    free_kzt: 318420,
    pending_coupons: 21,
    gift_share_percent: 15.5,
    popular_drinks: [
      { drink_name: "Капучино 250 мл", count: 482 },
      { drink_name: "Кофе Латте", count: 365 },
      { drink_name: "Американо 250 мл", count: 312 },
      { drink_name: "Флэт уайт", count: 198 },
      { drink_name: "Раф", count: 141 },
    ],
  }),
  getOwnerTransactions: async (): Promise<OwnerTransaction[]> =>
    demoTransactions.map((t) => ({
      id: t.id,
      created_at: t.created_at,
      card_code: demoCard.card_code,
      guest_name: "Айдос",
      drink_name: t.drink_name,
      price_kzt: t.price_kzt,
      type: t.type,
      barista_name: t.barista_name,
      is_reverted: t.is_reverted,
    })),
  updateDrink: async (
    id: string,
    patch: Partial<Pick<Drink, "price_kzt" | "can_earn_stamp" | "can_redeem_free">>
  ): Promise<Drink> => {
    demoDrinks = demoDrinks.map((d) => (d.id === id ? { ...d, ...patch } : d));
    const found = demoDrinks.find((d) => d.id === id);
    if (!found) throw new Error("Напиток не найден");
    return found;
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
  getCafeEvents: async (): Promise<CafeEvent[]> =>
    [...demoCafeEvents].sort((a, b) =>
      `${a.event_date} ${a.event_time}`.localeCompare(
        `${b.event_date} ${b.event_time}`
      )
    ),
  createCafeEvent: async (input: CafeEventInput): Promise<CafeEvent> => {
    const created: CafeEvent = {
      id: `evt-${Date.now()}`,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      event_date: input.event_date,
      event_time: input.event_time.trim(),
      badge: input.badge,
      created_by: "demo-owner",
      created_at: nowIso(),
    };
    demoCafeEvents.push(created);
    return created;
  },
  updateCafeEvent: async (
    id: string,
    patch: Partial<CafeEventInput>
  ): Promise<CafeEvent> => {
    demoCafeEvents = demoCafeEvents.map((ev) =>
      ev.id === id
        ? {
            ...ev,
            ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
            ...(patch.description !== undefined
              ? { description: patch.description?.trim() || null }
              : {}),
            ...(patch.event_date !== undefined
              ? { event_date: patch.event_date }
              : {}),
            ...(patch.event_time !== undefined
              ? { event_time: patch.event_time.trim() }
              : {}),
            ...(patch.badge !== undefined ? { badge: patch.badge } : {}),
          }
        : ev
    );
    const updated = demoCafeEvents.find((ev) => ev.id === id);
    if (!updated) throw new Error("Событие не найдено");
    return updated;
  },
  deleteCafeEvent: async (id: string): Promise<void> => {
    demoCafeEvents = demoCafeEvents.filter((ev) => ev.id !== id);
  },
  getMyPlannedVisits: async (): Promise<PlannedVisit[]> =>
    demoPlannedVisits
      .filter((v) => v.user_id === "demo-guest")
      .map(({ guest_name: _g, card_code: _c, ...rest }) => rest)
      .sort((a, b) =>
        `${a.visit_date} ${a.visit_time}`.localeCompare(
          `${b.visit_date} ${b.visit_time}`
        )
      ),
  createPlannedVisit: async (input: {
    visit_date: string;
    visit_time: string;
    visit_format?: VisitFormat;
    note?: string | null;
  }): Promise<PlannedVisit> => {
    const created = {
      id: `pv-${Date.now()}`,
      user_id: "demo-guest",
      visit_date: input.visit_date,
      visit_time: input.visit_time.trim(),
      visit_format: input.visit_format ?? ("dine_in" as VisitFormat),
      note: input.note?.trim() || null,
      guest_name: "Айдос",
      card_code: demoCard.card_code,
      created_at: nowIso(),
    };
    demoPlannedVisits.push(created);
    const { guest_name: _g, card_code: _c, ...visit } = created;
    return visit;
  },
  deletePlannedVisit: async (id: string): Promise<void> => {
    demoPlannedVisits = demoPlannedVisits.filter((v) => v.id !== id);
  },
  getHallLoad: async (): Promise<HallLoadSlot[]> => {
    const counts = new Map<string, HallLoadSlot>();
    for (const v of demoPlannedVisits) {
      if (v.visit_format !== "dine_in") continue;
      const key = `${v.visit_date}|${v.visit_time}`;
      const existing = counts.get(key);
      if (existing) {
        existing.dine_in_count += 1;
      } else {
        counts.set(key, {
          visit_date: v.visit_date,
          visit_time: v.visit_time,
          dine_in_count: 1,
        });
      }
    }
    return Array.from(counts.values());
  },
  getOwnerPlannedVisits: async (): Promise<OwnerPlannedVisit[]> =>
    demoPlannedVisits
      .map((v) => ({
        id: v.id,
        visit_date: v.visit_date,
        visit_time: v.visit_time,
        visit_format: v.visit_format,
        note: v.note,
        guest_name: v.guest_name,
        card_code: v.card_code,
        created_at: v.created_at,
      }))
      .sort((a, b) =>
        `${a.visit_date} ${a.visit_time}`.localeCompare(
          `${b.visit_date} ${b.visit_time}`
        )
      ),
};
