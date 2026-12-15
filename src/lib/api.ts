import { supabase } from "@/lib/supabase";
import { demoApi } from "@/lib/demoData";
import {
  DEFAULT_APP_SETTINGS,
  getImpersonatedUserId,
  isDevSandboxActive,
} from "@/lib/devSandbox";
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

function useDemo(forDevPanel = false): boolean {
  return !supabase || (!forDevPanel && isDevSandboxActive());
}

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
  if (useDemo(false)) {
    const impersonatedId = getImpersonatedUserId();
    if (impersonatedId) return demoApi.devGetGuestCard(impersonatedId);
    return demoApi.getCard();
  }

  const impersonatedId = getImpersonatedUserId();
  if (impersonatedId) {
    const { data, error } = await supabase!.rpc("dev_get_guest_card", {
      p_user_id: impersonatedId,
    });
    if (error) throw error;
    return data as LoyaltyCard;
  }

  const {
    data: { user },
  } = await supabase!.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase!
    .from("cards")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (error) throw error;
  return data as LoyaltyCard;
}

export async function fetchDrinks(): Promise<Drink[]> {
  if (useDemo(false)) return demoApi.getDrinks();
  const { data, error } = await supabase!
    .from("drinks")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Drink[];
}

export async function fetchAllDrinks(): Promise<Drink[]> {
  if (useDemo(true)) return demoApi.getAllDrinks();
  const { data, error } = await supabase!
    .from("drinks")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Drink[];
}

export async function createDrink(input: DrinkInput): Promise<Drink> {
  if (useDemo(true)) return demoApi.createDrink(input);
  const { data, error } = await supabase!
    .from("drinks")
    .insert({
      name: input.name.trim(),
      category: input.category.trim(),
      price_kzt: Math.max(0, Math.round(input.price_kzt)),
      can_earn_stamp: Boolean(input.can_earn_stamp),
      can_redeem_free: Boolean(input.can_redeem_free),
      is_active: input.is_active ?? true,
      sort_order: input.sort_order ?? 100,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data as Drink;
}

export async function deleteDrink(id: string): Promise<void> {
  if (useDemo(true)) return demoApi.deleteDrink(id);
  const { error } = await supabase!.from("drinks").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchGuestTransactions(): Promise<GuestTransaction[]> {
  if (useDemo(false)) {
    const impersonatedId = getImpersonatedUserId();
    if (impersonatedId) return demoApi.devGetGuestTransactions(impersonatedId);
    return demoApi.getGuestTransactions();
  }

  const impersonatedId = getImpersonatedUserId();
  if (impersonatedId) {
    const { data, error } = await supabase!.rpc("dev_get_guest_transactions", {
      p_user_id: impersonatedId,
      p_limit: 100,
    });
    if (error) throw error;
    return (data ?? []) as GuestTransaction[];
  }

  const { data, error } = await supabase!
    .from("transactions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw error;
  return (data ?? []) as GuestTransaction[];
}

export async function fetchBaristaProfiles(): Promise<BaristaProfile[]> {
  if (useDemo(false)) return demoApi.getBaristaProfiles();
  const { data, error } = await supabase!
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
  if (useDemo(false)) return demoApi.lookupGuest(cardCode);
  const { data, error } = await supabase!.rpc("lookup_guest_by_card", {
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
  if (useDemo(false)) return demoApi.awardStamp(cardCode, drinkId, baristaName);
  const { data, error } = await supabase!.rpc("award_stamp", {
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
  if (useDemo(false)) return demoApi.redeemFreeCup(cardCode, drinkId, baristaName);
  const { data, error } = await supabase!.rpc("redeem_free_cup", {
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
  if (useDemo(false)) return demoApi.undoLastTransaction(transactionId);
  const { data, error } = await supabase!.rpc("undo_last_transaction", {
    p_transaction_id: transactionId,
  });
  if (error) throw error;
  return data;
}

export async function fetchBaristaShiftTransactions(): Promise<
  BaristaShiftTransaction[]
> {
  if (useDemo(false)) return demoApi.getBaristaShift();
  const { data, error } = await supabase!.rpc("get_barista_shift_transactions");
  if (error) throw error;
  return (data ?? []) as BaristaShiftTransaction[];
}

export async function fetchOwnerDashboardStats(): Promise<OwnerDashboardStats> {
  if (useDemo(false)) return demoApi.getOwnerStats();
  const { data, error } = await supabase!.rpc("get_owner_dashboard_stats");
  if (error) throw error;
  return data as OwnerDashboardStats;
}

export async function fetchOwnerTransactions(
  limit = 200
): Promise<OwnerTransaction[]> {
  if (useDemo(false)) return demoApi.getOwnerTransactions();
  const { data, error } = await supabase!.rpc("get_owner_transactions", {
    p_limit: limit,
  });
  if (error) throw error;
  return (data ?? []) as OwnerTransaction[];
}

export async function updateDrink(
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
  >,
  options?: { forDevPanel?: boolean }
): Promise<Drink> {
  if (useDemo(options?.forDevPanel ?? false)) {
    return demoApi.updateDrink(id, patch);
  }
  const { data, error } = await supabase!
    .from("drinks")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return data as Drink;
}

export async function listTeamMembers(): Promise<TeamMember[]> {
  if (useDemo(false)) return demoApi.listTeam();
  const { data, error } = await supabase!.rpc("list_team_members");
  if (error) throw error;
  return (data ?? []) as TeamMember[];
}

export async function setUserRoleByEmail(
  email: string,
  role: "guest" | "barista"
): Promise<void> {
  if (useDemo(false)) return demoApi.setRoleByEmail(email, role);
  const { error } = await supabase!.rpc("set_user_role_by_email", {
    p_email: email,
    p_role: role,
  });
  if (error) throw error;
}

export async function addBaristaProfile(
  displayName: string,
  options?: { forDevPanel?: boolean }
): Promise<void> {
  if (useDemo(options?.forDevPanel ?? false)) {
    return demoApi.addBaristaProfile(displayName);
  }
  const { error } = await supabase!
    .from("barista_profiles")
    .insert({ display_name: displayName.trim() });
  if (error) throw error;
}

export async function removeBaristaProfile(
  id: string,
  options?: { forDevPanel?: boolean }
): Promise<void> {
  if (useDemo(options?.forDevPanel ?? false)) {
    return demoApi.removeBaristaProfile(id);
  }
  const { error } = await supabase!
    .from("barista_profiles")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

export async function fetchAppSettings(): Promise<AppSettings> {
  if (useDemo(true)) return demoApi.getAppSettings();
  try {
    const { data, error } = await supabase!
      .from("app_settings")
      .select("*")
      .eq("id", 1)
      .single();
    if (error || !data) return DEFAULT_APP_SETTINGS;
    return data as AppSettings;
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export async function updateAppSettings(
  patch: Partial<Omit<AppSettings, "id" | "updated_at">>
): Promise<AppSettings> {
  if (useDemo(true)) return demoApi.updateAppSettings(patch);
  const { data, error } = await supabase!
    .from("app_settings")
    .update(patch)
    .eq("id", 1)
    .select("*")
    .single();
  if (error) throw error;
  return data as AppSettings;
}

export async function fetchDevOverviewStats(): Promise<DevOverviewStats> {
  if (useDemo(true)) return demoApi.getDevOverviewStats();
  const { data, error } = await supabase!.rpc("dev_get_overview_stats");
  if (error) throw error;
  return data as DevOverviewStats;
}

export async function fetchDevUsers(params?: {
  search?: string;
  role?: UserRole | "all";
  limit?: number;
}): Promise<DevUserRecord[]> {
  if (useDemo(true)) {
    return demoApi.listDevUsers(params?.search, params?.role);
  }
  const { data, error } = await supabase!.rpc("dev_list_users", {
    p_search: params?.search ?? null,
    p_role: params?.role ?? null,
    p_limit: params?.limit ?? 200,
  });
  if (error) throw error;
  return (data ?? []) as DevUserRecord[];
}

export async function devUpdateUserRole(
  userId: string,
  role: Exclude<UserRole, "developer">
): Promise<void> {
  if (useDemo(true)) return demoApi.devUpdateUserRole(userId, role);
  const { error } = await supabase!.rpc("dev_update_user_role", {
    p_user_id: userId,
    p_role: role,
  });
  if (error) throw error;
}

export async function devUpdateGuestCard(
  userId: string,
  stamps: number,
  freeCups: number
): Promise<LoyaltyCard> {
  if (useDemo(true)) return demoApi.devUpdateGuestCard(userId, stamps, freeCups);
  const { data, error } = await supabase!.rpc("dev_update_guest_card", {
    p_user_id: userId,
    p_stamps: stamps,
    p_free_cups: freeCups,
  });
  if (error) throw error;
  return data as LoyaltyCard;
}

export async function devResetLoyaltyData(
  options: DevResetOptions
): Promise<DevResetResult> {
  if (useDemo(true)) return demoApi.devResetLoyaltyData(options);
  const { data, error } = await supabase!.rpc("dev_reset_loyalty_data", {
    p_reset_transactions: options.resetTransactions,
    p_reset_free_cups: options.resetFreeCups,
    p_reset_stamps: options.resetStamps,
  });
  if (error) throw error;
  return data as DevResetResult;
}
