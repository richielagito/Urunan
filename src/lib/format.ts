import type {
  BadgeKey,
  BillSession,
  CustomBadgeKey,
  SplitCalculation,
} from "../types/bill.js";

export const CERAMIC_COLORS = [
  "#E85D3F", // Persimmon Coral
  "#2E8B67", // Mint Sage
  "#3B7DDD", // Sky Blue
  "#CC8B18", // Warm Amber
  "#8F56B8", // Soft Plum
  "#D45B7A", // Rose Clay
  "#26888A", // Deep Teal
  "#6C8B3E", // Olive Leaf
  "#C84B31", // Terracotta
  "#4F46E5", // Indigo Glaze
  "#B85D19", // Burnt Ochre
  "#1E88A8", // Cerulean Sea
  "#A83D65", // Mulberry
  "#3D7A5A", // Pine Ceramic
  "#7C6A56", // Warm Taupe
  "#5B6770", // Slate Stone
] as const;

export const EMOJI_PRESETS = [
  "🦊", "🐼", "🐨", "🐱", "🐶", "🐸", "🦁", "🐯",
  "🐻", "🐰", "🐙", "🐧", "🐵", "🦄", "🦖", "🐥",
  "🦉", "🐝", "🦋", "🐳", "😎", "🤠", "🥳", "🤩",
  "🤓", "🫠", "👻", "🤖", "👽", "🧙", "🥷", "👑",
  "🎩", "✨", "🍜", "🍕", "🍣", "🍔", "🥟", "🌮",
  "🍗", "🍟", "☕", "🧋", "🍵", "🍩", "🍰", "🍦",
] as const;

export const CUSTOM_BADGE_PRESETS: ReadonlyArray<{
  key: CustomBadgeKey;
  icon: string;
  labelKey: string;
}> = [
  { key: "ultah", icon: "🎂", labelKey: "badge_ultah" },
  { key: "sopir", icon: "🚗", labelKey: "badge_sopir" },
  { key: "fotografer", icon: "📸", labelKey: "badge_fotografer" },
  { key: "gajian", icon: "💸", labelKey: "badge_gajian" },
  { key: "tanggaltua", icon: "🍜", labelKey: "badge_tanggaltua" },
  { key: "pedas", icon: "🌶️", labelKey: "badge_pedas" },
  { key: "boba", icon: "🧋", labelKey: "badge_boba" },
  { key: "mainchar", icon: "🌟", labelKey: "badge_mainchar" },
];

const BADGE_CLASS_LOOKUP: Record<BadgeKey, string> = {
  sultan: "krum-badge-sultan",
  gajian: "krum-badge-sultan",
  pedas: "krum-badge-sultan",
  hemat: "krum-badge-hemat",
  donatur: "krum-badge-hemat",
  beban: "krum-badge-beban",
  boba: "krum-badge-beban",
  balance: "krum-badge-balance",
  tanggaltua: "krum-badge-balance",
  kafein: "krum-badge-amber",
  nyemil: "krum-badge-amber",
  mainchar: "krum-badge-amber",
  sosialita: "krum-badge-sky",
  sopir: "krum-badge-sky",
  fotografer: "krum-badge-sky",
  maruk: "krum-badge-rose",
  ultah: "krum-badge-rose",
  solo: "krum-badge-teal",
};

export function getBadgeClassName(key: BadgeKey): string {
  return BADGE_CLASS_LOOKUP[key] ?? "krum-badge-balance";
}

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

export interface ShareMessageLabels {
  total: string;
  transferTo: string;
  openDetailsPrompt: string;
  badgeLabel: (key: string) => string;
}

export function buildShareTemplateText(
  bill: BillSession,
  calc: SplitCalculation,
  labels: ShareMessageLabels
): string {
  const title = bill.billName.trim() || "krum Split";
  const lines: string[] = [
    `*${title}* — krum`,
    `${labels.total}: ${formatRupiah(calc.totalReceiptCost)}`,
    "",
  ];

  for (const p of bill.participants) {
    const amount = calc.individualTotals[p.id] ?? 0;
    const badge = calc.badges[p.id];
    const badgeText = badge ? ` (${labels.badgeLabel(badge.key)})` : "";
    lines.push(`${p.emoji} ${p.name}: ${formatRupiah(amount)}${badgeText}`);
  }

  if (calc.payer) {
    const paymentSuffix = bill.paymentNote.trim()
      ? ` — ${bill.paymentNote.trim()}`
      : "";
    lines.push("");
    lines.push(`${labels.transferTo}: ${calc.payer.name}${paymentSuffix}`);
  }

  lines.push("");
  lines.push(labels.openDetailsPrompt);
  return lines.join("\n");
}

export function buildFullShareMessage(
  bill: BillSession,
  calc: SplitCalculation,
  shareUrl: string,
  labels: ShareMessageLabels
): string {
  return `${buildShareTemplateText(bill, calc, labels)}\n${shareUrl}`;
}
