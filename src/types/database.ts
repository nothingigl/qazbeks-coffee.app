export type UserRole = "guest" | "barista" | "owner";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoyaltyCard {
  id: string;
  user_id: string;
  card_code: string;
  stamps: number;
  free_cups: number;
  total_stamps_earned: number;
  total_free_redeemed: number;
  created_at: string;
  updated_at: string;
}

export interface Drink {
  id: string;
  name: string;
  category: string;
  price_kzt: number;
  can_earn_stamp: boolean;
  can_redeem_free: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface BaristaProfile {
  id: string;
  display_name: string;
  user_id: string | null;
  is_active: boolean;
}

export type TransactionType = "paid" | "free_redeem";

export interface GuestTransaction {
  id: string;
  card_id: string;
  guest_user_id: string;
  drink_id: string | null;
  drink_name: string;
  price_kzt: number;
  type: TransactionType;
  barista_name: string;
  stamps_after: number;
  free_cups_after: number;
  triggered_free_cup: boolean;
  is_reverted: boolean;
  reverted_at: string | null;
  created_at: string;
}

export interface BaristaGuestLookup {
  card_id: string;
  card_code: string;
  guest_name: string;
  stamps: number;
  free_cups: number;
  stamps_today: number;
}

export interface BaristaShiftTransaction {
  id: string;
  created_at: string;
  card_code: string;
  guest_name: string;
  drink_name: string;
  type: TransactionType;
  barista_name: string;
  is_reverted: boolean;
}

export interface OwnerTransaction {
  id: string;
  created_at: string;
  card_code: string;
  guest_name: string;
  drink_name: string;
  price_kzt: number;
  type: TransactionType;
  barista_name: string;
  is_reverted: boolean;
}

export interface PopularDrinkStat {
  drink_name: string;
  count: number;
}

export interface OwnerDashboardStats {
  paid_count: number;
  paid_kzt: number;
  free_count: number;
  free_kzt: number;
  pending_coupons: number;
  gift_share_percent: number;
  popular_drinks: PopularDrinkStat[];
}

export interface TeamMember {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
}

export interface AwardStampResult {
  transaction_id: string;
  card_code: string;
  guest_name: string;
  drink_name: string;
  stamps: number;
  free_cups: number;
  triggered_free_cup: boolean;
  stamps_today: number;
}

export interface RedeemFreeCupResult {
  transaction_id: string;
  card_code: string;
  guest_name: string;
  drink_name: string;
  stamps: number;
  free_cups: number;
}

export type CafeEventBadge = "event" | "promo" | "holiday" | "notice";

export interface CafeEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string; // YYYY-MM-DD
  event_time: string; // e.g. '18:00'
  badge: CafeEventBadge;
  created_by: string | null;
  created_at: string;
}

export interface CafeEventInput {
  title: string;
  description?: string | null;
  event_date: string;
  event_time: string;
  badge: CafeEventBadge;
}

export type VisitFormat = "dine_in" | "takeaway";

export interface PlannedVisit {
  id: string;
  user_id: string;
  visit_date: string; // YYYY-MM-DD
  visit_time: string; // e.g. '18:00'
  visit_format: VisitFormat;
  note: string | null;
  created_at: string;
}

export interface OwnerPlannedVisit {
  id: string;
  visit_date: string;
  visit_time: string;
  visit_format: VisitFormat;
  note: string | null;
  guest_name: string;
  card_code: string | null;
  created_at: string;
}

export interface HallLoadSlot {
  visit_date: string;
  visit_time: string;
  dine_in_count: number;
}

