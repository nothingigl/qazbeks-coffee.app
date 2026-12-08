import { Linking, Platform } from "react-native";

/**
 * Переключите на `true` сразу после загрузки собранного файла `qazbeks-coffee.apk`
 * в GitHub Releases. Пока стоит `false`, кнопка Android (.apk) открывает
 * аккуратную модалку с предложением установить PWA в 1 клик (без 404).
 */
export const IS_APK_PUBLISHED = false;

/**
 * Ссылка на скачивание Android .apk (GitHub Releases).
 * После сборки через EAS Build загрузите .apk в последний Release с именем qazbeks-coffee.apk
 */
export const APK_DOWNLOAD_URL =
  "https://github.com/nothingigl/qazbeks-coffee.app/releases/latest/download/qazbeks-coffee.apk";

/**
 * Основная страница кофейни QAZBEK'S COFFEE в Instagram.
 * Замените на финальный адрес вашего аккаунта.
 */
export const INSTAGRAM_URL = "https://instagram.com/qazbeks.coffee";

/**
 * Карточка кофейни QAZBEK'S COFFEE в 2ГИС.
 * Вставьте сюда прямую ссылку на филиал из приложения 2ГИС.
 */
export const TWOGIS_URL = "https://2gis.kz/";

/**
 * Номер WhatsApp для связи с кофейней и поддержки (формат: https://wa.me/77001234567).
 * Замените цифры на актуальный рабочий номер.
 */
export const WHATSAPP_URL = "https://wa.me/77000000000";

/**
 * Кроссплатформенное открытие внешних ссылок:
 * - На вебе: в новой вкладке (`_blank`)
 * - На Android/iOS: через системный `Linking.openURL`
 */
export function openExternalUrl(url: string): void {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  Linking.openURL(url).catch(() => {});
}
