import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Camera, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";

export type ScanToastStatus = "idle" | "scanning" | "success" | "error";

interface ScanStatusToastProps {
  status: ScanToastStatus;
  previewUrl: string | null;
  progressText: string;
  progressPct: number;
  elapsedSec: number;
  error: string | null;
  onCancel: () => void;
  onDismiss: () => void;
}

const SUCCESS_DISMISS_MS = 4200;

interface ScanningBodyProps {
  previewUrl: string | null;
  progressText: string;
  progressPct: number;
  elapsedSec: number;
  onCancel: () => void;
}

function ScanningToastBody({
  previewUrl,
  progressText,
  progressPct,
  elapsedSec,
  onCancel,
}: ScanningBodyProps) {
  const { t } = useTranslation();
  const clampedScale = Math.max(0.08, Math.min(1, progressPct / 100));

  return (
    <div className="flex items-center gap-3 p-3">
      <div
        className="relative w-10 h-[52px] rounded-xl overflow-hidden border shrink-0 flex items-center justify-center"
        style={{
          borderColor: "var(--krum-border-strong)",
          background: "var(--krum-surface-subtle)",
        }}
      >
        {previewUrl ? (
          <>
            <img
              src={previewUrl}
              alt="Receipt preview"
              className="w-full h-full object-cover"
            />
            <div className="krum-scan-mini-laser" aria-hidden="true" />
          </>
        ) : (
          <Camera className="size-4" style={{ color: "var(--krum-accent)" }} />
        )}
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-xs font-extrabold tracking-tight truncate"
            style={{ color: "var(--krum-ink)" }}
          >
            {t("scan_toast_title")}
          </span>
          {elapsedSec >= 3 && (
            <span
              className="krum-mono text-[11px] font-semibold px-1.5 py-0.5 rounded-full shrink-0"
              style={{
                background: "var(--krum-surface-subtle)",
                color: "var(--krum-muted)",
              }}
            >
              {t("scan_elapsed_sec", { sec: elapsedSec })}
            </span>
          )}
        </div>

        <div
          className="text-[11px] font-semibold truncate"
          style={{ color: "var(--krum-accent)" }}
        >
          {progressText || t("scan_stage_1")}
        </div>

        <div
          className="w-full h-1 rounded-full overflow-hidden"
          style={{ background: "var(--krum-surface-subtle)" }}
        >
          <div
            className="h-full w-full rounded-full origin-left transition-transform duration-300"
            style={{
              transform: `scaleX(${clampedScale})`,
              background: "var(--krum-accent)",
            }}
          />
        </div>

        <span
          className="text-[11px] truncate"
          style={{ color: "var(--krum-muted)" }}
        >
          {t("scan_toast_nonblocking")}
        </span>
      </div>

      <button
        type="button"
        onClick={onCancel}
        aria-label={t("scan_cancel_aria")}
        className="krum-btn-secondary px-2.5 py-1.5 text-[11px] shrink-0"
      >
        {t("cancel_btn")}
      </button>
    </div>
  );
}

interface NoticeBodyProps {
  variant: "success" | "error";
  toastId: string;
  supportsPopover: boolean;
  message: string;
  onDismiss: () => void;
}

function NoticeToastBody({
  variant,
  toastId,
  supportsPopover,
  message,
  onDismiss,
}: NoticeBodyProps) {
  const { t } = useTranslation();
  const isSuccess = variant === "success";

  return (
    <div className={`flex ${isSuccess ? "items-center" : "items-start"} gap-3 p-3`}>
      <span
        className={`w-[38px] h-[38px] rounded-full inline-flex items-center justify-center shrink-0 ${
          isSuccess ? "" : "mt-0.5"
        }`}
        style={{
          background: isSuccess ? "var(--krum-success-bg)" : "var(--krum-danger-bg)",
          color: isSuccess ? "var(--krum-success-fg)" : "var(--krum-danger-fg)",
        }}
      >
        {isSuccess ? <Check className="size-4.5" /> : <AlertCircle className="size-4.5" />}
      </span>

      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <span
          className="text-xs font-extrabold tracking-tight"
          style={{ color: isSuccess ? "var(--krum-success-fg)" : "var(--krum-ink)" }}
        >
          {isSuccess ? t("scan_modal_success_title") : t("scan_modal_error_title")}
        </span>
        <span
          className={`text-[11px] ${isSuccess ? "leading-snug" : "leading-relaxed break-words"}`}
          style={{ color: "var(--krum-muted)" }}
        >
          {message}
        </span>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label={t("scan_dismiss_aria")}
        className="krum-btn-secondary w-7 h-7 inline-flex items-center justify-center shrink-0"
        {...(supportsPopover
          ? { popoverTarget: toastId, popoverTargetAction: "hide" }
          : {})}
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}

function getLiveMessage(
  status: ScanToastStatus,
  progressText: string,
  error: string | null,
  t: (key: string) => string
): string {
  if (status === "scanning") return progressText || t("scan_toast_title");
  if (status === "success") return progressText || t("scan_modal_success_title");
  if (status === "error") return error || t("scan_modal_error_title");
  return "";
}

export default function ScanStatusToast({
  status,
  previewUrl,
  progressText,
  progressPct,
  elapsedSec,
  error,
  onCancel,
  onDismiss,
}: ScanStatusToastProps) {
  const { t } = useTranslation();
  const toastId = useId();
  const popoverRef = useRef<HTMLDivElement>(null);
  const onDismissRef = useRef(onDismiss);
  const lastAnnouncedRef = useRef<string>("");
  const [isInteracting, setIsInteracting] = useState(false);

  const isVisible = status !== "idle";
  const supportsPopover =
    typeof HTMLElement !== "undefined" &&
    Object.hasOwn(HTMLElement.prototype, "popover");

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (status !== "success" || isInteracting) return;
    const timerId = window.setTimeout(() => {
      onDismissRef.current();
    }, SUCCESS_DISMISS_MS);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [status, progressText, isInteracting]);

  useEffect(() => {
    const el = popoverRef.current;
    if (!el || !isVisible) return;

    const hasPopoverApi = typeof el.showPopover === "function";
    if (hasPopoverApi) {
      try {
        if (!el.matches(":popover-open")) el.showPopover();
      } catch {
        el.classList.add(":popover-open");
      }
    } else {
      el.classList.add(":popover-open");
    }

    return () => {
      el.classList.remove(":popover-open");
      if (hasPopoverApi) {
        try {
          if (el.matches(":popover-open")) el.hidePopover();
        } catch {
          // Ignore cleanup errors during unmount
        }
      }
    };
  }, [isVisible]);

  const liveMessage = getLiveMessage(status, progressText, error, t);

  useEffect(() => {
    if (status === "idle") {
      lastAnnouncedRef.current = "";
      return;
    }
    if (!liveMessage || liveMessage === lastAnnouncedRef.current) return;
    lastAnnouncedRef.current = liveMessage;

    const docWithNotify = document as Document & {
      ariaNotify?: (message: string) => void;
    };
    if (typeof docWithNotify.ariaNotify === "function") {
      try {
        docWithNotify.ariaNotify(liveMessage);
      } catch {
        // Live region fallback handles announcement
      }
    }
  }, [status, liveMessage]);

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className="krum-scan-toast-region"
      role="region"
      aria-label={t("scan_region_label")}
    >
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>

      {isVisible && (
        <div
          ref={popoverRef}
          id={toastId}
          className="krum-scan-toast krum-card-float"
          data-status={status}
          style={supportsPopover ? undefined : { display: "block" }}
          onPointerEnter={() => setIsInteracting(true)}
          onPointerLeave={() => setIsInteracting(false)}
          onFocusCapture={() => setIsInteracting(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsInteracting(false);
            }
          }}
          {...({ popover: "manual" } as Record<string, string>)}
        >
          {status === "scanning" ? (
            <ScanningToastBody
              previewUrl={previewUrl}
              progressText={progressText}
              progressPct={progressPct}
              elapsedSec={elapsedSec}
              onCancel={() => {
                setIsInteracting(false);
                onCancel();
              }}
            />
          ) : (
            <NoticeToastBody
              variant={status === "success" ? "success" : "error"}
              toastId={toastId}
              supportsPopover={supportsPopover}
              message={status === "success" ? progressText : error ?? ""}
              onDismiss={() => {
                setIsInteracting(false);
                onDismiss();
              }}
            />
          )}
        </div>
      )}
    </div>,
    document.body
  );
}
