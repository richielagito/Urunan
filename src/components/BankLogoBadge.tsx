import { Landmark } from "lucide-react";
import {
  getPaymentProviderMeta,
  type PaymentProviderKey,
} from "@/lib/paymentInfo";
import bcaLogo from "@/assets/banks/bca.svg?url";
import bluLogo from "@/assets/banks/blu.svg?url";
import mandiriLogo from "@/assets/banks/mandiri.svg?url";
import briLogo from "@/assets/banks/bri.svg?url";
import bniLogo from "@/assets/banks/bni.svg?url";
import bsiLogo from "@/assets/banks/bsi.svg?url";
import cimbLogo from "@/assets/banks/cimb.svg?url";
import permataLogo from "@/assets/banks/permata.svg?url";
import danamonLogo from "@/assets/banks/danamon.svg?url";
import ocbcLogo from "@/assets/banks/ocbc.svg?url";
import jagoLogo from "@/assets/banks/jago.svg?url";
import seabankLogo from "@/assets/banks/seabank.svg?url";
import jeniusLogo from "@/assets/banks/jenius.svg?url";
import gopayLogo from "@/assets/banks/gopay.svg?url";
import ovoLogo from "@/assets/banks/ovo.svg?url";
import danaLogo from "@/assets/banks/dana.svg?url";
import shopeepayLogo from "@/assets/banks/shopeepay.svg?url";
import linkajaLogo from "@/assets/banks/linkaja.svg?url";
import qrisLogo from "@/assets/banks/qris.svg?url";

interface BankLogoBadgeProps {
  provider: PaymentProviderKey | null;
  size?: "sm" | "control";
}

const BANK_LOGO_URLS: Record<PaymentProviderKey, string> = {
  bca: bcaLogo,
  blu: bluLogo,
  mandiri: mandiriLogo,
  bri: briLogo,
  bni: bniLogo,
  bsi: bsiLogo,
  cimb: cimbLogo,
  permata: permataLogo,
  danamon: danamonLogo,
  ocbc: ocbcLogo,
  jago: jagoLogo,
  seabank: seabankLogo,
  jenius: jeniusLogo,
  gopay: gopayLogo,
  ovo: ovoLogo,
  dana: danaLogo,
  shopeepay: shopeepayLogo,
  linkaja: linkajaLogo,
  qris: qrisLogo,
};

export default function BankLogoBadge({ provider, size = "sm" }: BankLogoBadgeProps) {
  const meta = getPaymentProviderMeta(provider);
  const sizeClass =
    size === "control"
      ? "w-[56px] h-[var(--krum-control-h)] rounded-[var(--krum-radius-sm)]"
      : "w-[54px] h-[34px] rounded-[10px]";

  if (!meta || !provider) {
    return (
      <span
        className={`${sizeClass} inline-flex items-center justify-center shrink-0`}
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

  return (
    <span
      className={`${sizeClass} px-1.5 py-1 inline-flex items-center justify-center shrink-0`}
      style={{
        background: "#FFFFFF",
        border: "1px solid var(--krum-border)",
      }}
    >
      <img
        src={BANK_LOGO_URLS[provider]}
        alt={meta.label}
        loading="eager"
        decoding="sync"
        className="max-w-full max-h-full w-auto h-auto object-contain block"
      />
    </span>
  );
}
