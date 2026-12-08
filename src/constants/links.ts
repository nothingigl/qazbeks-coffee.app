import { Linking, Platform } from "react-native";

/**
 * Основная страница кофейни QAZBEK'S COFFEE в Instagram.
 * Замените на финальный адрес вашего аккаунта.
 */
export const INSTAGRAM_URL = "https://instagram.com/qazbeks.coffee";

/**
 * Карточка кофейни QAZBEK'S COFFEE в 2ГИС.
 */
export const TWOGIS_URL = "https://go.2gis.com/MXLer";

/**
 * Номер WhatsApp для связи с кофейней и поддержки (+7 771 637 89 79).
 */
export const WHATSAPP_URL = "https://wa.me/77716378979";

/**
 * Кроссплатформенное открытие внешних ссылок:
 * - На вебе: в новой вкладке (`_blank`)
 * - На мобильных устройствах: через системный `Linking.openURL`
 */
export function openExternalUrl(url: string): void {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  Linking.openURL(url).catch(() => {});
}
