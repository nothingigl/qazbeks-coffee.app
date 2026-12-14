import { supabase } from "@/lib/supabase";
import { demoApi } from "@/lib/demoData";
import type {
  AwardStampResult,
  BaristaGuestLookup,
  BaristaProfile,
  BaristaShiftTransaction,
  Drink,
  GuestTransaction,
  LoyaltyCard,
  OwnerDashboardStats,
  OwnerTransaction,
  RedeemFreeCupResult,
  TeamMember,
  UserProfile,
} from "@/types/database";

export async function fetchMyProfile(): Promise<UserProfile | null> {
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error) throw error;
  return data as UserProfile;
}

export async function completeOnboarding(
  fullName: string,
  phone: string
): Promise<UserProfile> {
  if (!supabase) {
    return {
      id: "demo-guest",
      email: "guest@qazbeks.coffee",
      full_name: fullName,
      phone,
      role: "guest",
      onboarding_completed: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }
  const { data, error } = await supabase.rpc("complete_onboarding", {
    p_full_name: fullName,
    p_phone: phone,
  });
  if (error) throw error;
  return data as UserProfile;
}

export async function fetchMyCard(): Promise<LoyaltyCard | null> {
  if (!supabase) return demoApi.getCard();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("cards")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (error) throw error;
  return data as LoyaltyCard;
}

export async function fetchDrinks(): Promise<Drink[]> {
  if (!supabase) return demoApi.getDrinks();
  const { data, error } = await supabase
    .from("drinks")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Drink[];
}

export async function fetchGuestTransactions(): Promise<GuestTransaction[]> {
  if (!supabase) return demoApi.getGuestTransactions();
  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw error;
  return (data ?? []) as GuestTransaction[];
}

export async function fetchBaristaProfiles(): Promise<BaristaProfile[]> {
  if (!supabase) return demoApi.getBaristaProfiles();
  const { data, error } = await supabase
    .from("barista_profiles")
    .select("*")
    .eq("is_active", true)
    .order("display_name", { ascending: true });

  if (error) throw error;
  return (data ?? []) as BaristaProfile[];
}

export async function lookupGuestByCard(
  cardCode: string
): Promise<BaristaGuestLookup | null> {
  if (!supabase) return demoApi.lookupGuest(cardCode);
  const { data, error } = await supabase.rpc("lookup_guest_by_card", {
    p_card_code: cardCode,
  });
  if (error) throw error;
  const rows = (data ?? []) as BaristaGuestLookup[];
  return rows[0] ?? null;
}

export async function awardStamp(
  cardCode: string,
  drinkId: string,
  baristaName: string
): Promise<AwardStampResult> {
  if (!supabase) return demoApi.awardStamp(cardCode, drinkId, baristaName);
  const { data, error } = await supabase.rpc("award_stamp", {
    p_card_code: cardCode,
    p_drink_id: drinkId,
    p_barista_name: baristaName,
  });
  if (error) throw error;
  return data as AwardStampResult;
}

export async function redeemFreeCup(
  cardCode: string,
  drinkId: string,
  baristaName: string
): Promise<RedeemFreeCupResult> {
  if (!supabase) return demoApi.redeemFreeCup(cardCode, drinkId, baristaName);
  const { data, error } = await supabase.rpc("redeem_free_cup", {
    p_card_code: cardCode,
    p_drink_id: drinkId,
    p_barista_name: baristaName,
  });
  if (error) throw error;
  return data as RedeemFreeCupResult;
}

export async function undoLastTransaction(transactionId: string): Promise<{
  transaction_id: string;
  card_code: string;
  stamps: number;
  free_cups: number;
  reverted: boolean;
}> {
  if (!supabase) return demoApi.undoLastTransaction(transactionId);
  const { data, error } = await supabase.rpc("undo_last_transaction", {
    p_transaction_id: transactionId,
  });
  if (error) throw error;
  return data;
}

export async function fetchBaristaShiftTransactions(): Promise<
  BaristaShiftTransaction[]
> {
  if (!supabase) return demoApi.getBaristaShift();
  const { data, error } = await supabase.rpc("get_barista_shift_transactions");
  if (error) throw error;
  return (data ?? []) as BaristaShiftTransaction[];
}

export async function fetchOwnerDashboardStats(): Promise<OwnerDashboardStats> {
  if (!supabase) return demoApi.getOwnerStats();
  const { data, error } = await supabase.rpc("get_owner_dashboard_stats");
  if (error) throw error;
  return data as OwnerDashboardStats;
}

export async function fetchOwnerTransactions(
  limit = 200
): Promise<OwnerTransaction[]> {
  if (!supabase) return demoApi.getOwnerTransactions();
  const { data, error } = await supabase.rpc("get_owner_transactions", {
    p_limit: limit,
  });
  if (error) throw error;
  return (data ?? []) as OwnerTransaction[];
}

export async function updateDrink(
  id: string,
  patch: Partial<Pick<Drink, "price_kzt" | "can_earn_stamp" | "can_redeem_free">>
): Promise<Drink> {
  if (!supabase) return demoApi.updateDrink(id, patch);
  const { data, error } = await supabase
    .from("drinks")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return data as Drink;
}

export async function listTeamMembers(): Promise<TeamMember[]> {
  if (!supabase) return demoApi.listTeam();
  const { data, error } = await supabase.rpc("list_team_members");
  if (error) throw error;
  return (data ?? []) as TeamMember[];
}

export async function setUserRoleByEmail(
  email: string,
  role: "guest" | "barista"
): Promise<void> {
  if (!supabase) return demoApi.setRoleByEmail(email, role);
  const { error } = await supabase.rpc("set_user_role_by_email", {
    p_email: email,
    p_role: role,
  });
  if (error) throw error;
}

export async function addBaristaProfile(displayName: string): Promise<void> {
  if (!supabase) return demoApi.addBaristaProfile(displayName);
  const { error } = await supabase
    .from("barista_profiles")
    .insert({ display_name: displayName.trim() });
  if (error) throw error;
}

export async function removeBaristaProfile(id: string): Promise<void> {
  if (!supabase) return demoApi.removeBaristaProfile(id);
  const { error } = await supabase
    .from("barista_profiles")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

