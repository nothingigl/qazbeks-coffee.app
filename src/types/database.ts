export type UserRole = "guest" | "barista" | "owner" | "developer";

export type ForceNewYearMode = "auto" | "on" | "off";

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

export interface AppSettings {
  id: number;
  instagram_url: string;
  twogis_url: string;
  whatsapp_url: string;
  guest_banner_enabled: boolean;
  guest_banner_text: string;
  daily_stamp_limit: number;
  force_new_year_mode: ForceNewYearMode;
  updated_at?: string;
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

export interface DrinkInput {
  name: string;
  category: string;
  price_kzt: number;
  can_earn_stamp: boolean;
  can_redeem_free: boolean;
  is_active?: boolean;
  sort_order?: number;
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

export interface DevUserRecord {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  onboarding_completed: boolean;
  created_at: string;
  card_id: string | null;
  card_code: string | null;
  stamps: number;
  free_cups: number;
  total_stamps_earned: number;
  total_free_redeemed: number;
}

export interface DevOverviewStats {
  total_users: number;
  guests_count: number;
  baristas_count: number;
  owners_count: number;
  developers_count: number;
  onboarded_guests_count: number;
  active_guests_total: number;
  active_guests_7d: number;
  active_guests_30d: number;
  new_users_today: number;
  new_users_7d: number;
  new_users_30d: number;
  total_drinks: number;
  active_drinks: number;
  eligible_drinks: number;
  paid_count: number;
  paid_kzt: number;
  free_count: number;
  free_kzt: number;
  pending_coupons: number;
  total_stamps_on_cards: number;
  popular_drinks: PopularDrinkStat[];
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

export interface DevResetOptions {
  resetTransactions: boolean;
  resetFreeCups: boolean;
  resetStamps: boolean;
}

export interface DevResetResult {
  deleted_transactions: number;
  updated_cards: number;
  reset_transactions: boolean;
  reset_free_cups: boolean;
  reset_stamps: boolean;
}
