import { Platform, Share } from "react-native";
import type { OwnerTransaction } from "@/types/database";

function escapeCsv(value: string | number | boolean): string {
  const s = String(value);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildTransactionsCsv(rows: OwnerTransaction[]): string {
  const header = [
    "Дата и время",
    "Карта",
    "Гость",
    "Напиток",
    "Тип",
    "Сумма (₸)",
    "Бариста",
    "Статус",
  ].join(",");

  const body = rows.map((r) =>
    [
      escapeCsv(new Date(r.created_at).toLocaleString("ru-RU")),
      escapeCsv(r.card_code),
      escapeCsv(r.guest_name),
      escapeCsv(r.drink_name),
      escapeCsv(r.type === "paid" ? "Штамп (+1)" : "6-я бесплатно"),
      escapeCsv(r.price_kzt),
      escapeCsv(r.barista_name),
      escapeCsv(r.is_reverted ? "Отменено" : "Проведено"),
    ].join(",")
  );

  // UTF-8 BOM for Excel Cyrillic compatibility
  return "\uFEFF" + [header, ...body].join("\n");
}

export async function exportTransactionsCsv(rows: OwnerTransaction[]): Promise<void> {
  const csv = buildTransactionsCsv(rows);
  const filename = `qazbeks-5plus1-${new Date().toISOString().slice(0, 10)}.csv`;

  if (Platform.OS === "web" && typeof document !== "undefined") {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return;
  }

  await Share.share({
    title: filename,
    message: csv,
  });
}
