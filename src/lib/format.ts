import type { BillSession, SplitCalculation } from "@/types/bill";

export const CERAMIC_COLORS = [
  "#E85D3F", // Persimmon Coral
  "#2E8B67", // Mint Sage
  "#3B7DDD", // Sky Blue
  "#CC8B18", // Warm Amber
  "#8F56B8", // Soft Plum
  "#D45B7A", // Rose Clay
  "#26888A", // Deep Teal
  "#6C8B3E", // Olive Leaf
] as const;

export const EMOJI_PRESETS = [
  "🦊", "🐼", "🐨", "🐱", "🐸", "🦁",
  "🐙", "🐧", "🐶", "🐵", "🦄", "🦖",
  "🍕", "🍜", "☕", "🧋", "🍣", "🥑",
  "🍩", "🍔", "👑", "🎩", "✨", "🌿",
] as const;

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded).toLocaleString("id-ID");
  return rounded < 0 ? `-Rp${absFormatted}` : `Rp${absFormatted}`;
}

export function formatRupiahInput(value: number | string): string {
  if (
    value === undefined ||
    value === null ||
    value === "" ||
    value === 0 ||
    value === "0"
  ) {
    return "";
  }
  const numString = value.toString().replace(/[^0-9]/g, "");
  if (!numString) return "";
  return parseInt(numString, 10).toLocaleString("id-ID");
}

export function parseRupiahInput(value: string): number {
  const cleanString = value.replace(/[^0-9]/g, "");
  return cleanString ? parseInt(cleanString, 10) : 0;
}

export function inferItemEmoji(name: string): string {
  const lower = name.toLowerCase();
  if (
    lower.includes("kopi") ||
    lower.includes("coffee") ||
    lower.includes("latte") ||
    lower.includes("espresso") ||
    lower.includes("americano")
  ) {
    return "☕";
  }
  if (lower.includes("boba") || lower.includes("matcha") || lower.includes("milk tea")) {
    return "🧋";
  }
  if (lower.includes("teh") || lower.includes("tea")) {
    return "🍵";
  }
  if (
    lower.includes("jeruk") ||
    lower.includes("jus") ||
    lower.includes("juice") ||
    lower.includes("soda") ||
    lower.includes("lemon")
  ) {
    return "🍊";
  }
  if (
    lower.includes("bakmi") ||
    lower.includes("mie") ||
    lower.includes("ramen") ||
    lower.includes("noodle") ||
    lower.includes("udon") ||
    lower.includes("pasta")
  ) {
    return "🍜";
  }
  if (
    lower.includes("pangsit") ||
    lower.includes("gyoza") ||
    lower.includes("dimsum") ||
    lower.includes("dumpling") ||
    lower.includes("siomay")
  ) {
    return "🥟";
  }
  if (lower.includes("sate") || lower.includes("skewer") || lower.includes("yakitori")) {
    return "🍢";
  }
  if (lower.includes("nasi") || lower.includes("rice") || lower.includes("lontong") || lower.includes("bubur")) {
    return "🍚";
  }
  if (lower.includes("pizza")) return "🍕";
  if (lower.includes("burger")) return "🍔";
  if (lower.includes("ayam") || lower.includes("chicken") || lower.includes("sayap") || lower.includes("wings")) {
    return "🍗";
  }
  if (lower.includes("sushi") || lower.includes("sashimi") || lower.includes("salmon")) {
    return "🍣";
  }
  if (lower.includes("kentang") || lower.includes("fries")) return "🍟";
  if (lower.includes("kue") || lower.includes("cake") || lower.includes("dessert") || lower.includes("roti")) {
    return "🍰";
  }
  if (lower.includes("es krim") || lower.includes("ice cream") || lower.includes("gelato")) {
    return "🍨";
  }
  return "🍽️";
}

export function formatShortDate(isoDate: string, lang: "id" | "en"): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function buildWhatsAppSummary(
  bill: BillSession,
  calc: SplitCalculation,
  labels: {
    total: string;
    transferTo: string;
    badgeLabel: (key: string) => string;
  }
): string {
  const title = bill.billName.trim() || "Krum Split";
  const lines: string[] = [`*${title}* — krum`, "----------------"];

  for (const p of bill.participants) {
    const amount = calc.individualTotals[p.id] ?? 0;
    const badge = calc.badges[p.id];
    const badgeText = badge ? ` (${labels.badgeLabel(badge.key)})` : "";
    lines.push(`${p.emoji} ${p.name}: ${formatRupiah(amount)}${badgeText}`);
  }

  lines.push("----------------");
  lines.push(`${labels.total}: ${formatRupiah(calc.totalReceiptCost)}`);

  if (calc.payer) {
    const paymentSuffix = bill.paymentNote.trim()
      ? ` — ${bill.paymentNote.trim()}`
      : "";
    lines.push(`${labels.transferTo}: ${calc.payer.name}${paymentSuffix}`);
  }

  return lines.join("\n");
}
