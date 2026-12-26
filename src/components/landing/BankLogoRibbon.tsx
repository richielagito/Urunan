import { useTranslation } from "react-i18next";
import BankLogoBadge from "@/components/BankLogoBadge";
import type { PaymentProviderKey } from "@/lib/paymentInfo";

const FEATURED_PROVIDERS: ReadonlyArray<PaymentProviderKey> = [
  "bca",
  "mandiri",
  "bni",
  "bri",
  "bsi",
  "jago",
  "seabank",
  "gopay",
  "ovo",
  "dana",
  "shopeepay",
  "qris",
];

export default function BankLogoRibbon() {
  const { t } = useTranslation();

  return (
    <section
      aria-label={t("landing_banks_caption")}
      className="w-full max-w-4xl mx-auto px-5 sm:px-8 py-12 sm:py-16 text-center"
    >
      <div className="krum-reveal flex flex-col items-center gap-5">
        <p
          className="text-xs font-semibold tracking-wide"
          style={{ color: "var(--krum-muted)" }}
        >
          {t("landing_banks_caption")}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          {FEATURED_PROVIDERS.map((provider) => (
            <BankLogoBadge key={provider} provider={provider} />
          ))}
        </div>
      </div>
    </section>
  );
}
