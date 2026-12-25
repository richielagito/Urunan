import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BillSession, SplitCalculation } from "@/types/bill";
import { formatRupiah, formatShortDate } from "@/lib/format";
import KrumLogo, { KrumWordmark } from "@/components/KrumLogo";
import ParticipantBreakdownRow from "@/components/ParticipantBreakdownRow";

interface ShareRecapCardProps {
  bill: BillSession;
  split: SplitCalculation;
  expandable?: boolean;
  defaultExpanded?: boolean;
  showBrandHeader?: boolean;
  showWatermark?: boolean;
  isStaticExport?: boolean;
  actionSlot?: React.ReactNode;
  onCopyPayment?: (text: string) => void;
}

export default function ShareRecapCard({
  bill,
  split,
  expandable = false,
  defaultExpanded = false,
  showBrandHeader = false,
  showWatermark = false,
  isStaticExport = false,
  actionSlot,
  onCopyPayment,
}: ShareRecapCardProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "id";
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() =>
    defaultExpanded ? new Set(bill.participants.map((p) => p.id)) : new Set()
  );
  const [copiedPay, setCopiedPay] = useState(false);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopyPay = () => {
    if (!split.payer) return;
    const text = `${split.payer.name}${bill.paymentNote ? ` — ${bill.paymentNote}` : ""}`;
    if (onCopyPayment) {
      onCopyPayment(text);
    } else if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedPay(true);
    window.setTimeout(() => setCopiedPay(false), 1800);
  };

  const dateLabel = formatShortDate(bill.updatedAt || bill.createdAt, lang);

  return (
    <div className="krum-card p-5" style={{ borderRadius: 24 }}>
      {showBrandHeader && (
        <div
          className="flex items-center justify-between gap-2 pb-3 mb-3"
          style={{ borderBottom: "1px solid var(--krum-border)" }}
        >
          <KrumLogo size={26} />
          {dateLabel && (
            <span className="text-xs font-medium" style={{ color: "var(--krum-muted)" }}>
              {dateLabel}
            </span>
          )}
        </div>
      )}

      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <div
            className="text-xs font-medium truncate"
            style={{ color: "var(--krum-muted)" }}
          >
            {bill.billName.trim() || t("recap_title")}
          </div>
          <div className="krum-mono text-2xl font-bold tracking-tight mt-0.5">
            {formatRupiah(split.totalReceiptCost)}
          </div>
        </div>
        <span className="krum-badge krum-badge-balance shrink-0">
          {t("recap_meta_counts", {
            people: bill.participants.length,
            items: bill.items.length,
          })}
        </span>
      </div>

      {/* Per-person bars + optional expandable breakdown */}
      <div className="flex flex-col gap-2.5">
        {bill.participants.map((p) => {
          const total = split.individualTotals[p.id] ?? 0;
          const pct =
            split.totalReceiptCost > 0
              ? Math.max(0, Math.min(100, (total / split.totalReceiptCost) * 100))
              : 0;
          const isExpanded =
            defaultExpanded || (expandable && expandedIds.has(p.id));

          return (
            <ParticipantBreakdownRow
              key={p.id}
              bill={bill}
              participant={p}
              total={total}
              pct={pct}
              badge={split.badges[p.id]}
              extras={isExpanded ? split.participantExtras[p.id] : null}
              expandable={expandable}
              defaultExpanded={defaultExpanded}
              isExpanded={isExpanded}
              onToggleExpand={toggleExpand}
            />
          );
        })}
      </div>

      <div
        className="mt-4 pt-3 flex flex-col gap-1 text-xs"
        style={{
          borderTop: "1px solid var(--krum-border)",
          color: "var(--krum-muted)",
        }}
      >
        <div className="flex justify-between">
          <span>{t("subtotal_item")}</span>
          <span className="krum-mono">{formatRupiah(split.itemSubtotal)}</span>
        </div>
        {bill.tax > 0 && (
          <div className="flex justify-between">
            <span>{t("tax_short")}</span>
            <span className="krum-mono">{formatRupiah(bill.tax)}</span>
          </div>
        )}
        {bill.serviceCharge > 0 && (
          <div className="flex justify-between">
            <span>{t("service_short")}</span>
            <span className="krum-mono">{formatRupiah(bill.serviceCharge)}</span>
          </div>
        )}
        {bill.otherFees > 0 && (
          <div className="flex justify-between">
            <span>{t("other_short")}</span>
            <span className="krum-mono">{formatRupiah(bill.otherFees)}</span>
          </div>
        )}
        {bill.discount > 0 && (
          <div
            className="flex justify-between"
            style={{ color: "var(--krum-success-fg)" }}
          >
            <span>{t("discount_short")}</span>
            <span className="krum-mono">-{formatRupiah(bill.discount)}</span>
          </div>
        )}
      </div>

      {split.payer && (
        <div
          className="mt-3 p-3 rounded-2xl flex items-center justify-between gap-2 text-xs"
          style={{ background: "var(--krum-surface-subtle)" }}
        >
          <div className="min-w-0">
            <div style={{ color: "var(--krum-muted)" }}>
              {t("transfer_to")}{" "}
              <strong style={{ color: "var(--krum-ink)" }}>
                {split.payer.emoji} {split.payer.name}
              </strong>
            </div>
            <div
              className="krum-mono font-bold mt-0.5 truncate"
              style={{ color: "var(--krum-ink)" }}
            >
              {bill.paymentNote.trim() || "—"}
            </div>
          </div>
          {!isStaticExport && bill.paymentNote.trim() && (
            <button
              type="button"
              onClick={handleCopyPay}
              className="krum-btn-secondary w-8 h-8 inline-flex items-center justify-center shrink-0"
              aria-label={t("copy_payment_btn")}
              title={t("copy_payment_btn")}
            >
              {copiedPay ? (
                <Check className="size-3.5" style={{ color: "var(--krum-success-fg)" }} />
              ) : (
                <Copy className="size-3.5" />
              )}
            </button>
          )}
        </div>
      )}

      {actionSlot && <div className="mt-3">{actionSlot}</div>}

      {showWatermark && (
        <div
          className="text-center mt-4 pt-2.5 text-xs font-medium inline-flex items-center justify-center gap-1 flex-wrap w-full"
          style={{
            borderTop: "1px dashed var(--krum-border)",
            color: "var(--krum-muted)",
          }}
        >
          <span>{t("share_watermark_prefix")}</span>
          <KrumWordmark
            withMark
            markSize={15}
            className="text-xs mx-0.5"
            style={{ color: "var(--krum-ink)" }}
          />
          <span>· {t("share_watermark_suffix")}</span>
        </div>
      )}
    </div>
  );
}
