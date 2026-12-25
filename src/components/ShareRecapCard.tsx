import { useState } from "react";
import { ChevronDown, Copy, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BillSession, SplitCalculation } from "@/types/bill";
import { formatRupiah, formatShortDate } from "@/lib/format";
import { getParticipantItems } from "@/lib/splitMath";
import KrumLogo from "@/components/KrumLogo";

interface ShareRecapCardProps {
  bill: BillSession;
  split: SplitCalculation;
  compact?: boolean;
  expandable?: boolean;
  defaultExpanded?: boolean;
  showBrandHeader?: boolean;
  showWatermark?: boolean;
  actionSlot?: React.ReactNode;
  onCopyPayment?: (text: string) => void;
}

const BADGE_CLASS_MAP: Record<string, string> = {
  sultan: "krum-badge-sultan",
  hemat: "krum-badge-hemat",
  beban: "krum-badge-beban",
  balance: "krum-badge-balance",
};

export default function ShareRecapCard({
  bill,
  split,
  compact = false,
  expandable = false,
  defaultExpanded = false,
  showBrandHeader = false,
  showWatermark = false,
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

  const sultanPerson = bill.participants.find(
    (p) => split.badges[p.id]?.key === "sultan"
  );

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
    <div
      className={compact ? "krum-card-float p-4" : "krum-card p-5"}
      style={{ borderRadius: 24 }}
    >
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

      <div className="flex items-start justify-between gap-3 mb-3">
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
        {sultanPerson && (
          <span className="krum-badge krum-badge-sultan shrink-0">
            👑 {t("badge_sultan")}
          </span>
        )}
      </div>

      {/* Per-person bars + optional expandable breakdown */}
      <div className="flex flex-col gap-2">
        {bill.participants.map((p) => {
          const total = split.individualTotals[p.id] ?? 0;
          const pct =
            split.totalReceiptCost > 0
              ? Math.max(0, Math.min(100, (total / split.totalReceiptCost) * 100))
              : 0;
          const badge = split.badges[p.id];
          const isExpanded =
            defaultExpanded || (expandable && expandedIds.has(p.id));
          const items = isExpanded ? getParticipantItems(bill, p.id) : [];
          const extras = isExpanded ? split.participantExtras[p.id] : null;
          const hasExtras =
            extras &&
            (extras.tax > 0 ||
              extras.serviceCharge > 0 ||
              extras.otherFees > 0 ||
              extras.discount > 0);

          return (
            <div key={p.id} className="flex flex-col">
              {expandable && !defaultExpanded ? (
                <button
                  type="button"
                  onClick={() => toggleExpand(p.id)}
                  className="w-full flex items-center justify-between gap-2 bg-transparent border-0 p-0 cursor-pointer text-left"
                >
                  <span className="flex items-center gap-1.5 min-w-0 text-xs font-semibold">
                    <span>{p.emoji}</span>
                    <span className="truncate">{p.name}</span>
                    {!compact && badge && (
                      <span className={`krum-badge ${BADGE_CLASS_MAP[badge.key]}`}>
                        {badge.icon} {t(badge.labelKey)}
                      </span>
                    )}
                  </span>
                  <span className="krum-mono text-xs font-bold shrink-0 inline-flex items-center gap-1">
                    {formatRupiah(total)}
                    <ChevronDown
                      className={`size-3.5 transition-transform ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                      style={{ color: "var(--krum-muted)" }}
                    />
                  </span>
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 min-w-0 text-xs font-semibold">
                    <span>{p.emoji}</span>
                    <span className="truncate">{p.name}</span>
                    {!compact && badge && (
                      <span className={`krum-badge ${BADGE_CLASS_MAP[badge.key]}`}>
                        {badge.icon} {t(badge.labelKey)}
                      </span>
                    )}
                  </span>
                  <span className="krum-mono text-xs font-bold shrink-0">
                    {compact ? `${Math.round(pct)}%` : formatRupiah(total)}
                  </span>
                </div>
              )}

              <div
                className="w-full h-2 rounded-full overflow-hidden mt-1.5"
                style={{ background: "var(--krum-surface-subtle)" }}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-300"
                  style={{
                    width: `${Math.round(pct)}%`,
                    backgroundColor: p.color,
                    opacity: 0.88,
                  }}
                />
              </div>

              {isExpanded && (
                <div
                  className="mt-2 mb-1 pl-3 flex flex-col gap-1 text-xs"
                  style={{
                    borderLeft: `2px solid ${p.color}`,
                    color: "var(--krum-muted)",
                  }}
                >
                  {items.length === 0 ? (
                    <span>{t("no_assigned_items")}</span>
                  ) : (
                    <>
                      {items.map(({ item, splitCost, splitCount }) => (
                        <div key={item.id} className="flex justify-between gap-2">
                          <span className="truncate">
                            {item.name}
                            {splitCount > 1 ? ` (1/${splitCount})` : ""}
                          </span>
                          <span className="krum-mono shrink-0">
                            {formatRupiah(splitCost)}
                          </span>
                        </div>
                      ))}
                      {hasExtras && extras && (
                        <>
                          {extras.tax > 0 && (
                            <div className="flex justify-between gap-2">
                              <span>{t("tax_short")}</span>
                              <span className="krum-mono">
                                {formatRupiah(extras.tax)}
                              </span>
                            </div>
                          )}
                          {extras.serviceCharge > 0 && (
                            <div className="flex justify-between gap-2">
                              <span>{t("service_short")}</span>
                              <span className="krum-mono">
                                {formatRupiah(extras.serviceCharge)}
                              </span>
                            </div>
                          )}
                          {extras.otherFees > 0 && (
                            <div className="flex justify-between gap-2">
                              <span>{t("other_short")}</span>
                              <span className="krum-mono">
                                {formatRupiah(extras.otherFees)}
                              </span>
                            </div>
                          )}
                          {extras.discount > 0 && (
                            <div
                              className="flex justify-between gap-2"
                              style={{ color: "var(--krum-success-fg)" }}
                            >
                              <span>{t("discount_short")}</span>
                              <span className="krum-mono">
                                -{formatRupiah(extras.discount)}
                              </span>
                            </div>
                          )}
                        </>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!compact && (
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
      )}

      {!compact && split.payer && (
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
          {bill.paymentNote.trim() && (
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
          className="text-center mt-4 pt-2 text-xs font-medium"
          style={{
            borderTop: "1px dashed var(--krum-border)",
            color: "var(--krum-muted)",
          }}
        >
          {t("share_watermark")}
        </div>
      )}
    </div>
  );
}
