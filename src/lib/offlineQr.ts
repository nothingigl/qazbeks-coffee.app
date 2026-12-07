import AsyncStorage from "@react-native-async-storage/async-storage";

const OFFLINE_QR_KEY = "qazbeks_offline_qr_v1";

export interface CachedGuestCard {
  cardCode: string;
  guestName: string;
  stamps: number;
  freeCups: number;
  cachedAt: string;
}

export async function saveOfflineGuestCard(data: CachedGuestCard): Promise<void> {
  try {
    await AsyncStorage.setItem(OFFLINE_QR_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota issues
  }
}

export async function loadOfflineGuestCard(): Promise<CachedGuestCard | null> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_QR_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CachedGuestCard;
  } catch {
    return null;
  }
}

export async function clearOfflineGuestCard(): Promise<void> {
  try {
    await AsyncStorage.removeItem(OFFLINE_QR_KEY);
  } catch {
    // Ignore
  }
}
