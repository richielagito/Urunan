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

export function formatCompactRupiah(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  const sign = amount < 0 ? "-" : "";
  if (rounded >= 1_000_000) {
    const millions = rounded / 1_000_000;
    const formatted =
      rounded % 1_000_000 === 0
        ? String(millions)
        : millions.toFixed(1).replace(".", ",");
    return `${sign}${formatted}jt`;
  }
  if (rounded >= 1000) {
    return `${sign}${Math.round(rounded / 1000)}k`;
  }
  return `${sign}${rounded}`;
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
  if (
    lower.includes("gurame") ||
    lower.includes("ikan") ||
    lower.includes("kakap") ||
    lower.includes("lele") ||
    lower.includes("nila") ||
    lower.includes("tuna") ||
    lower.includes("fish")
  ) {
    return "🐟";
  }
  if (lower.includes("cumi") || lower.includes("squid") || lower.includes("sotong")) {
    return "🦑";
  }
  if (
    lower.includes("udang") ||
    lower.includes("shrimp") ||
    lower.includes("prawn") ||
    lower.includes("lobster")
  ) {
    return "🍤";
  }
  if (lower.includes("kepiting") || lower.includes("crab")) {
    return "🦀";
  }
  if (
    lower.includes("kangkung") ||
    lower.includes("sayur") ||
    lower.includes("capcay") ||
    lower.includes("brokoli") ||
    lower.includes("bayam") ||
    lower.includes("salad") ||
    lower.includes("gado") ||
    lower.includes("pecel") ||
    lower.includes("ketoprak") ||
    lower.includes("lalap")
  ) {
    return "🥬";
  }
  if (
    lower.includes("tahu") ||
    lower.includes("tempe") ||
    lower.includes("gorengan") ||
    lower.includes("bakwan") ||
    lower.includes("mendoan") ||
    lower.includes("otak") ||
    lower.includes("pempek") ||
    lower.includes("batagor") ||
    lower.includes("cilok") ||
    lower.includes("cireng")
  ) {
    return "🍢";
  }
  if (
    lower.includes("sambal") ||
    lower.includes("rica") ||
    lower.includes("balado") ||
    lower.includes("geprek")
  ) {
    return "🌶️";
  }
  if (lower.includes("bebek") || lower.includes("duck")) {
    return "🍗";
  }
  if (
    lower.includes("steak") ||
    lower.includes("sapi") ||
    lower.includes("beef") ||
    lower.includes("rendang") ||
    lower.includes("iga") ||
    lower.includes("buntut") ||
    lower.includes("empal") ||
    lower.includes("dendeng") ||
    lower.includes("babi") ||
    lower.includes("pork") ||
    lower.includes("wagyu")
  ) {
    return "🥩";
  }
  if (
    lower.includes("soto") ||
    lower.includes("sop") ||
    lower.includes("sup") ||
    lower.includes("bakso") ||
    lower.includes("rawon") ||
    lower.includes("gulai") ||
    lower.includes("tongseng") ||
    lower.includes("curry") ||
    lower.includes("kari") ||
    lower.includes("tom yum")
  ) {
    return "🍲";
  }
  if (
    lower.includes("martabak") ||
    lower.includes("waffle") ||
    lower.includes("pancake") ||
    lower.includes("crepe")
  ) {
    return "🧇";
  }
  if (
    lower.includes("croissant") ||
    lower.includes("toast") ||
    lower.includes("brioche") ||
    lower.includes("pastry")
  ) {
    return "🥐";
  }
  if (lower.includes("donat") || lower.includes("donut")) {
    return "🍩";
  }
  if (
    lower.includes("coklat") ||
    lower.includes("cokelat") ||
    lower.includes("chocolate")
  ) {
    return "🍫";
  }
  if (
    lower.includes("air") ||
    lower.includes("mineral") ||
    lower.includes("aqua") ||
    lower.includes("water")
  ) {
    return "💧";
  }
  if (
    lower.includes("bir") ||
    lower.includes("beer") ||
    lower.includes("soju") ||
    lower.includes("wine") ||
    lower.includes("cocktail")
  ) {
    return "🍺";
  }
  if (
    lower.includes("alpukat") ||
    lower.includes("mangga") ||
    lower.includes("stroberi") ||
    lower.includes("smoothie") ||
    lower.includes("milkshake")
  ) {
    return "🥤";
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
