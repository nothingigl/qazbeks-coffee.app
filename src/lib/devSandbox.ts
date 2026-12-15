import { INSTAGRAM_URL, TWOGIS_URL, WHATSAPP_URL } from "@/constants/links";
import type { AppSettings } from "@/types/database";

let sandboxActive = false;
let impersonatedUserId: string | null = null;

export function isDevSandboxActive(): boolean {
  return sandboxActive;
}

export function setDevSandboxActive(active: boolean): void {
  sandboxActive = active;
}

export function getImpersonatedUserId(): string | null {
  return impersonatedUserId;
}

export function setImpersonatedUserId(userId: string | null): void {
  impersonatedUserId = userId;
}

export interface SandboxGuestState {
  stamps: number;
  freeCups: number;
  guestName: string;
  cardCode: string;
  simulateOffline: boolean;
  confettiNonce: number;
  previewBannerEnabled: boolean;
  previewBannerText: string;
}

export const DEFAULT_SANDBOX_GUEST: SandboxGuestState = {
  stamps: 4,
  freeCups: 1,
  guestName: "Айдос (Тест)",
  cardCode: "QC-8492",
  simulateOffline: false,
  confettiNonce: 0,
  previewBannerEnabled: false,
  previewBannerText: "Новый сезонный раф уже на кассе!",
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  id: 1,
  instagram_url: INSTAGRAM_URL,
  twogis_url: TWOGIS_URL,
  whatsapp_url: WHATSAPP_URL,
  guest_banner_enabled: false,
  guest_banner_text: "",
  daily_stamp_limit: 3,
  force_new_year_mode: "auto",
};
