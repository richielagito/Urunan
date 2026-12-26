import { Share2, Download, Copy, Check, QrCode, CheckCircle2, Circle } from "lucide-react";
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

  return (
    <div
      className={
        isExpandedLayout
          ? "p-5 grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr] gap-5 items-start"
          : "p-4 flex flex-col gap-4"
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
  );
}
