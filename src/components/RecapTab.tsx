import { Share2, Copy, Check, QrCode, MessageSquare } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { BillSession, SplitCalculation } from "@/types/bill";
import { formatRupiah } from "@/lib/format";
import ShareRecapCard from "@/components/ShareRecapCard";

interface RecapTabProps {
  bill: BillSession;
  split: SplitCalculation;
  isSharingImage: boolean;
  onShareImage: () => void;
  onCopyWhatsApp: () => void;
  onCopyLink: () => void;
  onOpenQrDialog: () => void;
  onCopyPayment: (text: string) => void;
}

export default function RecapTab({
  bill,
  split,
  isSharingImage,
  onShareImage,
  onCopyWhatsApp,
  onCopyLink,
  onOpenQrDialog,
  onCopyPayment,
}: RecapTabProps) {
  const { t } = useTranslation();
  const [copiedLink, setCopiedLink] = useState(false);

  const handleLinkClick = () => {
    onCopyLink();
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div className="p-4 flex flex-col gap-4">
      <ShareRecapCard
        bill={bill}
        split={split}
        expandable
        onCopyPayment={onCopyPayment}
      />

      {/* Settlement transfers */}
      <div
        className="p-3.5 flex flex-col gap-2"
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
          <div className="flex flex-col gap-1.5">
            {split.transfers.map((tr) => (
              <div
                key={`${tr.from.id}-${tr.to.id}`}
                className="flex items-center justify-between gap-2 text-xs py-1"
              >
                <span className="truncate">
                  {tr.from.emoji} <strong>{tr.from.name}</strong>{" "}
                  <span style={{ color: "var(--krum-muted)" }}>
                    {t("settlement_pays")}
                  </span>{" "}
                  {tr.to.emoji} <strong>{tr.to.name}</strong>
                </span>
                <span className="krum-mono font-bold shrink-0">
                  {formatRupiah(tr.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Share Actions */}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onShareImage}
          disabled={isSharingImage}
          className="krum-btn-primary w-full py-2.5 px-4 text-xs inline-flex items-center justify-center gap-2"
        >
          <Share2 className="size-4" />
          <span>{isSharingImage ? t("sharing_image") : t("share_image_btn")}</span>
        </button>

        <button
          type="button"
          onClick={onCopyWhatsApp}
          className="krum-btn-secondary w-full py-2.5 px-4 text-xs inline-flex items-center justify-center gap-2"
        >
          <MessageSquare className="size-4" />
          <span>{t("copy_wa_btn")}</span>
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
                <span>OK</span>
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
  );
}
