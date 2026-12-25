export type PaymentProviderKey =
  | "bca"
  | "blu"
  | "mandiri"
  | "bri"
  | "bni"
  | "bsi"
  | "cimb"
  | "permata"
  | "danamon"
  | "ocbc"
  | "jago"
  | "seabank"
  | "jenius"
  | "gopay"
  | "ovo"
  | "dana"
  | "shopeepay"
  | "linkaja"
  | "qris";

export interface PaymentProviderMeta {
  key: PaymentProviderKey;
  label: string;
  bg: string;
  fg: string;
  accent?: string;
  patterns: RegExp[];
}

// Ordered so more specific matches (e.g. "blu BCA") win before broader ones ("BCA")
export const PAYMENT_PROVIDERS: ReadonlyArray<PaymentProviderMeta> = [
  { key: "blu", label: "blu", bg: "#00B4D8", fg: "#FFFFFF", accent: "#0077B6", patterns: [/\bblu\b/i] },
  { key: "bca", label: "BCA", bg: "#0060AF", fg: "#FFFFFF", accent: "#4EA8DE", patterns: [/\bbca\b/i] },
  { key: "mandiri", label: "Mandiri", bg: "#003D79", fg: "#FFFFFF", accent: "#FDB913", patterns: [/\bmandiri\b/i, /\blivin\b/i] },
  { key: "bri", label: "BRI", bg: "#00529C", fg: "#FFFFFF", accent: "#F37021", patterns: [/\bbri\b/i, /\bbrimo\b/i] },
  { key: "bni", label: "BNI", bg: "#006677", fg: "#FFFFFF", accent: "#F15A22", patterns: [/\bbni\b/i, /\bwondr\b/i] },
  { key: "bsi", label: "BSI", bg: "#00A39D", fg: "#FFFFFF", accent: "#F7941D", patterns: [/\bbsi\b/i] },
  { key: "cimb", label: "CIMB", bg: "#A3001E", fg: "#FFFFFF", accent: "#FFFFFF", patterns: [/\bcimb\b/i, /\bocto\b/i] },
  { key: "permata", label: "Permata", bg: "#5C9E31", fg: "#FFFFFF", accent: "#DDF2C8", patterns: [/\bpermata\b/i] },
  { key: "danamon", label: "Danamon", bg: "#F37021", fg: "#FFFFFF", accent: "#00703C", patterns: [/\bdanamon\b/i] },
  { key: "ocbc", label: "OCBC", bg: "#D91E2A", fg: "#FFFFFF", accent: "#FFFFFF", patterns: [/\bocbc\b/i] },
  { key: "jago", label: "Jago", bg: "#FFB800", fg: "#1A1A1A", accent: "#E85D3F", patterns: [/\bjago\b/i] },
  { key: "seabank", label: "SeaBank", bg: "#FF5722", fg: "#FFFFFF", accent: "#FFD2BF", patterns: [/\bseabank\b/i, /\bsea\s+bank\b/i] },
  { key: "jenius", label: "Jenius", bg: "#00A3E0", fg: "#FFFFFF", accent: "#BFEFFF", patterns: [/\bjenius\b/i, /\bbtpn\b/i] },
  { key: "gopay", label: "GoPay", bg: "#00AED6", fg: "#FFFFFF", accent: "#C6F3FC", patterns: [/\bgopay\b/i, /\bgo-pay\b/i] },
  { key: "ovo", label: "OVO", bg: "#4C3494", fg: "#FFFFFF", accent: "#B9A8EE", patterns: [/\bovo\b/i] },
  { key: "dana", label: "DANA", bg: "#118EEA", fg: "#FFFFFF", accent: "#A8DCFF", patterns: [/\bdana\b/i] },
  { key: "shopeepay", label: "ShopeePay", bg: "#EE4D2D", fg: "#FFFFFF", accent: "#FFD7CD", patterns: [/\bshopeepay\b/i, /\bspay\b/i, /\bshopee\s+pay\b/i] },
  { key: "linkaja", label: "LinkAja", bg: "#E82529", fg: "#FFFFFF", accent: "#FFD2D3", patterns: [/\blinkaja\b/i, /\blink\s+aja\b/i] },
  { key: "qris", label: "QRIS", bg: "#1A1A1A", fg: "#FFFFFF", accent: "#E85D3F", patterns: [/\bqris\b/i] },
];

export const QUICK_BANK_CHIPS: ReadonlyArray<{
  key: PaymentProviderKey;
  label: string;
}> = [
  { key: "bca", label: "BCA" },
  { key: "mandiri", label: "Mandiri" },
  { key: "bni", label: "BNI" },
  { key: "bri", label: "BRI" },
  { key: "jago", label: "Jago" },
  { key: "seabank", label: "SeaBank" },
  { key: "gopay", label: "GoPay" },
  { key: "ovo", label: "OVO" },
  { key: "dana", label: "DANA" },
  { key: "qris", label: "QRIS" },
];

const PROVIDER_BY_KEY = new Map<PaymentProviderKey, PaymentProviderMeta>(
  PAYMENT_PROVIDERS.map((p) => [p.key, p])
);

export function getPaymentProviderMeta(
  key: PaymentProviderKey | null
): PaymentProviderMeta | null {
  return key ? (PROVIDER_BY_KEY.get(key) ?? null) : null;
}

export interface ParsedPaymentInfo {
  provider: PaymentProviderKey | null;
  providerLabel: string | null;
  accountDisplay: string | null;
  accountDigits: string | null;
  accountHolder: string | null;
  copyValue: string;
  hasAccountNumber: boolean;
}

const ACCOUNT_NUMBER_REGEX = /(?:\+?\d[\d\s-]{5,}\d)/;
const ACCOUNT_HOLDER_REGEX = /(?:\ba\.\s*n\.?|\ba\s*\/\s*n\.?|\ban\b|\batas\s+nama)\s*[:.]?\s*(.+)$/i;

export function detectPaymentProvider(note: string): PaymentProviderMeta | null {
  const trimmed = note.trim();
  if (!trimmed) return null;
  for (const provider of PAYMENT_PROVIDERS) {
    if (provider.patterns.some((re) => re.test(trimmed))) {
      return provider;
    }
  }
  return null;
}

export function parsePaymentNote(note: string): ParsedPaymentInfo {
  const trimmed = note.trim();
  if (!trimmed) {
    return {
      provider: null,
      providerLabel: null,
      accountDisplay: null,
      accountDigits: null,
      accountHolder: null,
      copyValue: "",
      hasAccountNumber: false,
    };
  }

  const matchedProvider = detectPaymentProvider(trimmed);
  const numberMatch = ACCOUNT_NUMBER_REGEX.exec(trimmed);
  const accountDisplay = numberMatch ? numberMatch[0].trim() : null;
  const accountDigits = accountDisplay
    ? accountDisplay.replace(/\D/g, "")
    : null;
  const hasAccountNumber = Boolean(accountDigits && accountDigits.length >= 6);

  const holderMatch = ACCOUNT_HOLDER_REGEX.exec(trimmed);
  const accountHolder = holderMatch ? holderMatch[1].trim() || null : null;

  return {
    provider: matchedProvider?.key ?? null,
    providerLabel: matchedProvider?.label ?? null,
    accountDisplay: hasAccountNumber ? accountDisplay : null,
    accountDigits: hasAccountNumber ? accountDigits : null,
    accountHolder,
    copyValue: hasAccountNumber && accountDigits ? accountDigits : trimmed,
    hasAccountNumber,
  };
}

export function applyBankPrefix(currentNote: string, bankLabel: string): string {
  const trimmed = currentNote.trim();
  if (!trimmed) return `${bankLabel} `;

  for (const provider of PAYMENT_PROVIDERS) {
    for (const pattern of provider.patterns) {
      const anchored = new RegExp(`^${pattern.source}(?:\\s+bca)?`, "i");
      if (anchored.test(trimmed)) {
        const rest = trimmed.replace(anchored, "").trimStart();
        return rest ? `${bankLabel} ${rest}` : `${bankLabel} `;
      }
    }
  }

  return `${bankLabel} ${trimmed}`;
}
