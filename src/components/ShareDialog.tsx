import { useEffect, useRef, useState } from "react";
import { X, Copy, Check, Share2, Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import { generateQrDataUrl } from "@/lib/qr";
import { KrumWordmark } from "@/components/KrumLogo";

interface ShareDialogProps {
  open: boolean;
  shareUrl: string;
  isDownloadingImage: boolean;
  onClose: () => void;
  onCopyLink: () => void;
  onShareBill: () => void;
  onDownloadImage: () => void;
}

export default function ShareDialog({
  open,
  shareUrl,
  isDownloadingImage,
  onClose,
  onCopyLink,
  onShareBill,
  onDownloadImage,
}: ShareDialogProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [qrState, setQrState] = useState<{
    url: string;
    dataUrl: string;
    error: boolean;
  }>({ url: "", dataUrl: "", error: false });
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const copiedTimerRef = useRef<number | null>(null);

  const currentQrDataUrl = qrState.url === shareUrl ? qrState.dataUrl : "";
  const qrError = qrState.url === shareUrl && qrState.error;

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  // Sync React open prop with native <dialog>.showModal() / close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open && typeof dialog.showModal === "function") {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Safari fallback for closedby="any" light dismiss
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const handleClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const isInside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!isInside) {
        dialog.close();
      }
    };

    dialog.addEventListener("click", handleClick);
    return () => dialog.removeEventListener("click", handleClick);
  }, []);

  // Generate offline QR code when dialog opens
  useEffect(() => {
    if (!open || !shareUrl) return;
    let cancelled = false;

    generateQrDataUrl(shareUrl)
      .then((dataUrl) => {
        if (!cancelled) setQrState({ url: shareUrl, dataUrl, error: false });
      })
      .catch(() => {
        if (!cancelled) setQrState({ url: shareUrl, dataUrl: "", error: true });
      });

    return () => {
      cancelled = true;
    };
  }, [open, shareUrl]);

  const handleCopy = () => {
    onCopyLink();
    setCopiedLink(true);
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
    }
    copiedTimerRef.current = window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleDialogClose = () => {
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = null;
    }
    setCopiedLink(false);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="krum-dialog"
      aria-labelledby="krum-share-dialog-title"
      onClose={handleDialogClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="krum-card-float p-5 flex flex-col gap-4">
        <div
          className="flex items-start justify-between gap-2 pb-3"
          style={{ borderBottom: "1px solid var(--krum-border)" }}
        >
          <div>
            <h2
              id="krum-share-dialog-title"
              className="text-base font-extrabold tracking-tight inline-flex items-center gap-1.5 flex-wrap"
            >
              <span>{t("share_dialog_title_prefix")}</span>
              <KrumWordmark withMark markSize={18} className="text-base" />
              {t("share_dialog_title_suffix") && (
                <span>{t("share_dialog_title_suffix")}</span>
              )}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--krum-muted)" }}>
              {t("share_dialog_desc")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="krum-btn-secondary w-8 h-8 inline-flex items-center justify-center shrink-0"
            aria-label={t("share_dialog_close")}
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-3">
          <div
            className="p-3 rounded-2xl border flex items-center justify-center w-[264px] h-[264px]"
            style={{
              background: "#FFFFFF",
              borderColor: "var(--krum-border)",
            }}
          >
            {qrError ? (
              <span className="text-xs text-center" style={{ color: "var(--krum-muted)" }}>
                {t("qr_error")}
              </span>
            ) : currentQrDataUrl ? (
              <img
                src={currentQrDataUrl}
                alt="Krum Share QR Code"
                width={240}
                height={240}
                className="block rounded-lg"
              />
            ) : (
              <span className="text-xs" style={{ color: "var(--krum-muted)" }}>
                {t("qr_generating")}
              </span>
            )}
          </div>

          <div
            className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs"
            style={{
              background: "var(--krum-surface-subtle)",
              border: "1px solid var(--krum-border)",
            }}
          >
            <span className="krum-mono truncate" style={{ color: "var(--krum-muted)" }}>
              {shareUrl}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="krum-btn-secondary px-2.5 py-1 text-xs inline-flex items-center gap-1 shrink-0"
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
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onShareBill}
            className="krum-btn-primary py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5"
          >
            <Share2 className="size-3.5" />
            <span>{t("share_bill_btn")}</span>
          </button>
          <button
            type="button"
            onClick={onDownloadImage}
            disabled={isDownloadingImage}
            className="krum-btn-secondary py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5"
          >
            <Download className="size-3.5" />
            <span>{isDownloadingImage ? t("downloading_image") : t("download_image_btn")}</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
