import { useEffect, useRef, useState } from "react";
import { Copy, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Participant } from "@/types/bill";
import { parsePaymentNote } from "@/lib/paymentInfo";
import BankLogoBadge from "@/components/BankLogoBadge";

interface PaymentInfoCardProps {
  payer: Participant;
  paymentNote: string;
  isStaticExport?: boolean;
  onCopyPayment?: (text: string, isAccountNumber: boolean) => void;
}

export default function PaymentInfoCard({
  payer,
  paymentNote,
  isStaticExport = false,
  onCopyPayment,
}: PaymentInfoCardProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const parsed = parsePaymentNote(paymentNote);

  const handleCopy = () => {
    if (!parsed.copyValue) return;
    if (onCopyPayment) {
      onCopyPayment(parsed.copyValue, parsed.hasAccountNumber);
    } else if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(parsed.copyValue).catch(() => {});
    }
    setCopied(true);
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
    }
    copiedTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="mt-3 p-3 rounded-2xl flex items-center gap-2.5 text-xs"
      style={{ background: "var(--krum-surface-subtle)" }}
    >
      <BankLogoBadge provider={parsed.provider} />

      <div className="min-w-0 flex-1">
        <div
          className="truncate"
          style={{ color: "var(--krum-muted)" }}
        >
          {t("transfer_to")}{" "}
          <strong style={{ color: "var(--krum-ink)" }}>
            {payer.emoji} {payer.name}
          </strong>
          {!parsed.provider && parsed.customProviderLabel && (
            <span style={{ color: "var(--krum-muted)" }}>
              {" "}· <strong style={{ color: "var(--krum-ink)" }}>{parsed.customProviderLabel}</strong>
            </span>
          )}
        </div>

        {parsed.hasAccountNumber && parsed.accountDisplay ? (
          <div className="flex items-baseline gap-1.5 flex-wrap mt-0.5">
            <span
              className="krum-mono font-bold text-[13px] tracking-tight"
              style={{ color: "var(--krum-ink)" }}
            >
              {parsed.accountDisplay}
            </span>
            {parsed.accountHolder && (
              <span
                className="text-[11px] font-medium truncate"
                style={{ color: "var(--krum-muted)" }}
              >
                a.n. {parsed.accountHolder}
              </span>
            )}
          </div>
        ) : (
          <div
            className="krum-mono font-bold mt-0.5 truncate"
            style={{ color: "var(--krum-ink)" }}
          >
            {paymentNote.trim() || "—"}
          </div>
        )}
      </div>

      {!isStaticExport && Boolean(parsed.copyValue) && (
        <button
          type="button"
          onClick={handleCopy}
          className="krum-btn-secondary px-2.5 h-8 inline-flex items-center gap-1.5 text-xs shrink-0"
          aria-label={
            parsed.hasAccountNumber ? t("copy_account_aria") : t("copy_payment_btn")
          }
          title={
            parsed.hasAccountNumber ? t("copy_account_aria") : t("copy_payment_btn")
          }
        >
          {copied ? (
            <>
              <Check className="size-3.5" style={{ color: "var(--krum-success-fg)" }} />
              <span style={{ color: "var(--krum-success-fg)" }}>
                {t("copied_short")}
              </span>
            </>
          ) : (
            <>
              <Copy className="size-3.5" />
              <span>{t("copy_account_btn")}</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
