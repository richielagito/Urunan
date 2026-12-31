import {
  Share2,
  Download,
  Copy,
  Check,
  QrCode,
  CheckCircle2,
  Circle,
  Receipt,
  Users,
  AlertCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { BillSession, SplitCalculation } from "@/types/bill";
import { formatRupiah } from "@/lib/format";
import ShareRecapCard from "@/components/ShareRecapCard";

interface RecapTabProps {
  bill: BillSession;
  split: SplitCalculation;
  isDownloadingImage: boolean;
  isExpandedLayout?: boolean;
  onShareBill: () => void;
  onDownloadImage: () => void;
  onCopyLink: () => void;
  onOpenQrDialog: () => void;
  onCopyPayment: (text: string, isAccountNumber?: boolean) => void;
  onToggleParticipantSettled: (participantId: string) => void;
  onGoToItems?: () => void;
  onGoToCrew?: () => void;
  onGoToCanvas?: () => void;
  onSplitUnassignedItems?: () => void;
}

export default function RecapTab({
  bill,
  split,
  isDownloadingImage,
  isExpandedLayout = false,
  onShareBill,
  onDownloadImage,
  onCopyLink,
  onOpenQrDialog,
  onCopyPayment,
  onToggleParticipantSettled,
  onGoToItems,
  onGoToCrew,
  onGoToCanvas,
  onSplitUnassignedItems,
}: RecapTabProps) {
  const { t } = useTranslation();
  const [copiedLink, setCopiedLink] = useState(false);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const handleLinkClick = () => {
    onCopyLink();
    setCopiedLink(true);
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
    }
    copiedTimerRef.current = window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const missingItems = bill.items.length === 0;
  const missingCrew = bill.participants.length === 0;

  if (missingItems || missingCrew) {
    const emptyDesc =
      missingItems && missingCrew
        ? t("recap_empty_need_both")
        : missingItems
          ? t("recap_empty_need_items")
          : t("recap_empty_need_crew");

    return (
      <div className="p-4 sm:p-6">
        <div className="krum-card p-6 text-center max-w-sm mx-auto flex flex-col items-center gap-3">
          <span
            className="w-11 h-11 rounded-full inline-flex items-center justify-center"
            style={{
              background: "var(--krum-accent-soft)",
              color: "var(--krum-accent)",
            }}
          >
            {missingItems ? <Receipt className="size-5" /> : <Users className="size-5" />}
          </span>
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-extrabold" style={{ color: "var(--krum-ink)" }}>
              {t("recap_empty_title")}
            </h3>
            <p className="text-xs leading-relaxed" style={{ color: "var(--krum-muted)" }}>
              {emptyDesc}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {missingItems && onGoToItems && (
              <button
                type="button"
                onClick={onGoToItems}
                className="krum-btn-primary h-[var(--krum-control-h)] px-4 text-xs inline-flex items-center gap-1.5"
              >
                <Receipt className="size-3.5" />
                <span>{t("next_step_add_items_cta")}</span>
              </button>
            )}
            {missingCrew && onGoToCrew && (
              <button
                type="button"
                onClick={onGoToCrew}
                className={`${missingItems ? "krum-btn-secondary" : "krum-btn-primary"} h-[var(--krum-control-h)] px-4 text-xs inline-flex items-center gap-1.5`}
              >
                <Users className="size-3.5" />
                <span>{t("next_step_add_crew_cta")}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const partialBanner = !split.isSplitComplete ? (
    <div
      className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
      style={{
        background: "var(--krum-warn-bg)",
        color: "var(--krum-warn-fg)",
        border: "1px solid color-mix(in srgb, var(--krum-warn-fg) 22%, transparent)",
        borderRadius: "var(--krum-radius-md)",
      }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <AlertCircle className="size-4 shrink-0" />
        <span className="font-semibold">
          {t("recap_partial_banner", { count: split.unassignedItemCount })}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {onSplitUnassignedItems && (
          <button
            type="button"
            onClick={onSplitUnassignedItems}
            className="bg-transparent border-0 p-0 text-xs font-bold underline cursor-pointer"
            style={{ color: "var(--krum-warn-fg)" }}
          >
            {t("split_unassigned_btn")}
          </button>
        )}
        {onGoToCanvas && (
          <button
            type="button"
            onClick={onGoToCanvas}
            className="krum-btn-secondary px-2.5 py-1 text-xs"
          >
            {t("next_step_go_canvas_cta")}
          </button>
        )}
      </div>
    </div>
  ) : null;

  return (
    <div className={isExpandedLayout ? "p-5 flex flex-col gap-4" : "p-4 flex flex-col gap-4"}>
      {partialBanner}
      <div
        className={
          isExpandedLayout
            ? "grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr] gap-5 items-start"
            : "flex flex-col gap-4"
        }
      >
        <ShareRecapCard
          bill={bill}
          split={split}
          expandable
          onCopyPayment={onCopyPayment}
        />

        <div className="flex flex-col gap-4">
        {/* Settlement transfers with Paid / Lunas checklist */}
        <div
          className="p-3.5 flex flex-col gap-2.5"
          style={{
            background: "var(--krum-surface-subtle)",
            border: "1px solid var(--krum-border)",
            borderRadius: "var(--krum-radius-md)",
          }}
        >
          <h3 className="text-xs font-bold" style={{ color: "var(--krum-ink)" }}>
            {t("settlement_title")}
          </h3>

          {split.transfers.length === 0 ? (
            <p className="text-xs" style={{ color: "var(--krum-muted)" }}>
              {t("settlement_empty")}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {split.transfers.map((tr) => (
                <div
                  key={`${tr.from.id}-${tr.to.id}`}
                  className="flex items-center justify-between gap-2 text-xs py-1 px-2 rounded-xl"
                  style={{
                    background: "var(--krum-surface)",
                    border: "1px solid var(--krum-border)",
                    opacity: tr.isSettled ? 0.72 : 1,
                  }}
                >
                  <div
                    className={`min-w-0 flex-1 ${tr.isSettled ? "line-through" : ""}`}
                  >
                    <div className="truncate">
                      {tr.from.emoji} <strong>{tr.from.name}</strong>{" "}
                      <span style={{ color: "var(--krum-muted)" }}>
                        {t("settlement_pays")}
                      </span>{" "}
                      {tr.to.emoji} <strong>{tr.to.name}</strong>
                    </div>
                    <div
                      className="krum-mono font-bold mt-0.5"
                      style={{
                        color: tr.isSettled
                          ? "var(--krum-muted)"
                          : "var(--krum-ink)",
                      }}
                    >
                      {formatRupiah(tr.amount)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleParticipantSettled(tr.from.id)}
                    aria-pressed={tr.isSettled}
                    aria-label={`${tr.from.name}: ${
                      tr.isSettled ? t("settled_paid") : t("mark_settled")
                    }`}
                    className="px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                    style={
                      tr.isSettled
                        ? {
                            background: "var(--krum-success-bg)",
                            color: "var(--krum-success-fg)",
                            border: "1px solid transparent",
                          }
                        : {
                            background: "var(--krum-surface-subtle)",
                            color: "var(--krum-muted)",
                            border: "1px solid var(--krum-border)",
                          }
                    }
                  >
                    {tr.isSettled ? (
                      <CheckCircle2 className="size-3.5" />
                    ) : (
                      <Circle className="size-3.5" />
                    )}
                    <span>{t("settled_paid")}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Share Actions */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onShareBill}
            className="krum-btn-primary w-full py-2.5 px-4 text-xs inline-flex items-center justify-center gap-2"
          >
            <Share2 className="size-4" />
            <span>{t("share_bill_btn")}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadImage}
            disabled={isDownloadingImage}
            className="krum-btn-secondary w-full py-2.5 px-4 text-xs inline-flex items-center justify-center gap-2"
          >
            <Download className="size-4" />
            <span>{isDownloadingImage ? t("downloading_image") : t("download_image_btn")}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleLinkClick}
              className="krum-btn-secondary py-2 px-3 text-xs inline-flex items-center justify-center gap-1.5"
            >
              {copiedLink ? (
                <>
                  <Check className="size-3.5" style={{ color: "var(--krum-success-fg)" }} />
                  <span style={{ color: "var(--krum-success-fg)" }}>
                    {t("copied_short")}
                  </span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" />
                  <span>{t("copy_link_btn")}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenQrDialog}
              className="krum-btn-secondary py-2 px-3 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <QrCode className="size-3.5" />
              <span>{t("show_qr_btn")}</span>
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
