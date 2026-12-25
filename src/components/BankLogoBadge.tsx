import { Landmark } from "lucide-react";
import {
  getPaymentProviderMeta,
  type PaymentProviderKey,
} from "@/lib/paymentInfo";

interface BankLogoBadgeProps {
  provider: PaymentProviderKey | null;
}

const SHORT_LABEL_MAP: Record<PaymentProviderKey, { text: string; fontSize: number }> = {
  bca: { text: "BCA", fontSize: 11 },
  blu: { text: "blu", fontSize: 12 },
  mandiri: { text: "mandiri", fontSize: 8.5 },
  bri: { text: "BRI", fontSize: 11 },
  bni: { text: "BNI", fontSize: 11 },
  bsi: { text: "BSI", fontSize: 11 },
  cimb: { text: "CIMB", fontSize: 9.5 },
  permata: { text: "Permata", fontSize: 8.2 },
  danamon: { text: "Danamon", fontSize: 7.5 },
  ocbc: { text: "OCBC", fontSize: 9.5 },
  jago: { text: "Jago", fontSize: 10 },
  seabank: { text: "SeaBank", fontSize: 7.8 },
  jenius: { text: "Jenius", fontSize: 8.8 },
  gopay: { text: "gopay", fontSize: 9.5 },
  ovo: { text: "OVO", fontSize: 11 },
  dana: { text: "DANA", fontSize: 9.2 },
  shopeepay: { text: "SPay", fontSize: 9.8 },
  linkaja: { text: "LinkAja", fontSize: 8.2 },
  qris: { text: "QRIS", fontSize: 9.5 },
};

export default function BankLogoBadge({ provider }: BankLogoBadgeProps) {
  const meta = getPaymentProviderMeta(provider);

  if (!meta || !provider) {
    return (
      <span
        className="w-11 h-[30px] rounded-lg inline-flex items-center justify-center shrink-0"
        style={{
          background: "var(--krum-surface)",
          border: "1px solid var(--krum-border)",
          color: "var(--krum-muted)",
        }}
        aria-hidden="true"
      >
        <Landmark className="size-4" />
      </span>
    );
  }

  const label = SHORT_LABEL_MAP[provider];

  return (
    <svg
      width="44"
      height="30"
      viewBox="0 0 44 30"
      role="img"
      aria-label={meta.label}
      className="shrink-0 block rounded-lg"
    >
      <rect x="0" y="0" width="44" height="30" rx="8" fill={meta.bg} />

      {/* Subtle brand-inspired geometric motifs (100% offline vector, safe for JPEG export) */}
      {provider === "bca" && (
        <path
          d="M0 24 Q14 19 28 24 T44 22 L44 30 L0 30 Z"
          fill={meta.accent}
          fillOpacity="0.28"
        />
      )}
      {provider === "mandiri" && (
        <path
          d="M2 8 Q16 3 32 8 Q38 10 42 7"
          fill="none"
          stroke={meta.accent}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
      {provider === "bri" && (
        <path d="M32 0 L44 0 L44 12 Z" fill={meta.accent} fillOpacity="0.9" />
      )}
      {provider === "bni" && (
        <circle cx="37" cy="7" r="3" fill={meta.accent} />
      )}
      {provider === "bsi" && (
        <path
          d="M33 4 L39 4 L36 10 Z"
          fill={meta.accent}
        />
      )}
      {provider === "jago" && (
        <circle cx="37" cy="8" r="2.8" fill={meta.accent} />
      )}
      {provider === "gopay" && (
        <circle cx="6.5" cy="7.5" r="2.4" fill={meta.accent} fillOpacity="0.7" />
      )}
      {provider === "ovo" && (
        <circle
          cx="22"
          cy="15"
          r="11"
          fill="none"
          stroke={meta.accent}
          strokeOpacity="0.24"
          strokeWidth="2"
        />
      )}
      {provider === "dana" && (
        <path
          d="M0 23 Q22 18 44 25 L44 30 L0 30 Z"
          fill={meta.accent}
          fillOpacity="0.25"
        />
      )}
      {provider === "seabank" && (
        <circle cx="38" cy="23" r="6" fill={meta.accent} fillOpacity="0.22" />
      )}
      {provider === "qris" && (
        <>
          <rect x="4" y="4" width="4" height="4" rx="1" fill={meta.accent} />
          <rect x="36" y="4" width="4" height="4" rx="1" fill="#FFFFFF" fillOpacity="0.85" />
          <rect x="4" y="22" width="4" height="4" rx="1" fill="#FFFFFF" fillOpacity="0.85" />
        </>
      )}

      <text
        x="22"
        y={provider === "mandiri" ? 20.5 : 18.8}
        textAnchor="middle"
        fontSize={label.fontSize}
        fontWeight="800"
        fontStyle={provider === "bca" || provider === "ovo" ? "italic" : "normal"}
        letterSpacing={provider === "bca" || provider === "bri" || provider === "bni" ? "0.3" : "-0.2"}
        fill={meta.fg}
        style={{ fontFamily: "var(--font-sans)" }}
      >
        {label.text}
      </text>
    </svg>
  );
}
