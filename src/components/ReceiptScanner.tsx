import React, { useState, useRef, useEffect } from "react";
import { AlertCircle, Camera, Check, Loader2 } from "lucide-react";
import confetti from "canvas-confetti";
import { useTranslation } from "react-i18next";
import {
  parseReceiptWithGemini,
  type GeminiReceiptResult,
  type ParsedItem,
} from "@/lib/gemini";

interface ReceiptScannerProps {
  geminiApiKey: string;
  billName: string;
  compact?: boolean;
  onRequireSettings: () => void;
  onParsedItems: (items: ParsedItem[]) => void;
  onTaxDetected: (value: number) => void;
  onServiceDetected: (value: number) => void;
  onDiscountDetected: (value: number) => void;
  onOtherFeesDetected: (value: number) => void;
  onBillNameDetected: (value: string) => void;
  onNotify?: (message: string) => void;
}

interface ScanModalProps {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  isParsing: boolean;
  isSuccess: boolean;
  error: string | null;
  previewUrl: string | null;
  progressText: string;
  progressPct: number;
  onDismissError: () => void;
}

function ReceiptScanDialog({
  dialogRef,
  isParsing,
  isSuccess,
  error,
  previewUrl,
  progressText,
  progressPct,
  onDismissError,
}: ScanModalProps) {
  const { t } = useTranslation();
  const modalTitle = error
    ? t("scan_modal_error_title")
    : isSuccess
      ? t("scan_modal_success_title")
      : t("scan_modal_title");

  return (
    <dialog
      ref={dialogRef}
      className="krum-dialog"
      aria-labelledby="krum-scan-dialog-title"
      onCancel={(e) => {
        if (isParsing || isSuccess) e.preventDefault();
      }}
      onClose={() => {
        if (!isParsing && !isSuccess) onDismissError();
      }}
      {...({ closedby: isParsing || isSuccess ? "none" : "any" } as Record<string, string>)}
    >
      <div className="krum-card-float p-6 flex flex-col items-center gap-4 text-center">
        {error ? (
          <>
            <span
              className="w-12 h-12 rounded-full inline-flex items-center justify-center"
              style={{
                background: "var(--krum-danger-bg)",
                color: "var(--krum-danger-fg)",
              }}
            >
              <AlertCircle className="size-6" />
            </span>
            <div className="flex flex-col gap-1.5">
              <h2
                id="krum-scan-dialog-title"
                className="text-base font-extrabold tracking-tight"
                style={{ color: "var(--krum-ink)" }}
              >
                {modalTitle}
              </h2>
              <p
                className="text-xs leading-relaxed"
                style={{ color: "var(--krum-muted)" }}
                role="status"
                aria-live="polite"
              >
                {error}
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              className="krum-btn-primary px-6 py-2.5 text-xs"
            >
              {t("share_dialog_close")}
            </button>
          </>
        ) : (
          <>
            {previewUrl && (
              <div
                className="relative w-32 h-44 rounded-2xl overflow-hidden border"
                style={{
                  borderColor: isSuccess
                    ? "var(--krum-success-fg)"
                    : "var(--krum-border-strong)",
                  background: "var(--krum-surface-subtle)",
                  boxShadow: "0 10px 26px rgba(26, 26, 26, 0.08)",
                }}
              >
                <img
                  src={previewUrl}
                  alt="Receipt preview"
                  className="w-full h-full object-cover"
                  style={{ opacity: isSuccess ? 0.5 : 0.88 }}
                />
                {isSuccess ? (
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{ background: "rgba(233, 246, 240, 0.65)" }}
                  >
                    <span
                      className="w-12 h-12 rounded-full inline-flex items-center justify-center"
                      style={{
                        background: "var(--krum-success-fg)",
                        color: "#FFFFFF",
                      }}
                    >
                      <Check className="size-6" />
                    </span>
                  </div>
                ) : (
                  <div className="krum-scan-modal-laser" aria-hidden="true">
                    <div className="krum-scan-modal-laser-wash" />
                    <div className="krum-scan-modal-laser-line" />
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-1">
              <h2
                id="krum-scan-dialog-title"
                className="text-base font-extrabold tracking-tight"
                style={{
                  color: isSuccess ? "var(--krum-success-fg)" : "var(--krum-ink)",
                }}
              >
                {modalTitle}
              </h2>
              <p
                className="text-xs font-medium"
                style={{ color: isSuccess ? "var(--krum-success-fg)" : "var(--krum-accent)" }}
                role="status"
                aria-live="polite"
              >
                {progressText || t("scan_modal_hint")}
              </p>
            </div>

            {!isSuccess && (
              <div className="w-full max-w-[260px] flex flex-col gap-2">
                <div
                  className="w-full h-1.5 rounded-full overflow-hidden"
                  style={{ background: "var(--krum-surface-subtle)" }}
                >
                  <div
                    className="h-full w-full rounded-full origin-left transition-transform duration-300"
                    style={{
                      transform: `scaleX(${Math.max(0.08, Math.min(1, progressPct / 100))})`,
                      background: "var(--krum-accent)",
                    }}
                  />
                </div>
                <p className="text-[11px]" style={{ color: "var(--krum-muted)" }}>
                  {t("scan_modal_hint")}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}

interface ScanTriggerProps {
  compact: boolean;
  isParsing: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

function ScanTrigger({ compact, isParsing, onChange }: ScanTriggerProps) {
  const { t } = useTranslation();
  const icon = isParsing ? (
    <Loader2 className={compact ? "size-3.5 animate-spin" : "size-4 animate-spin"} />
  ) : (
    <Camera className={compact ? "size-3.5" : "size-4"} />
  );

  if (compact) {
    return (
      <label
        className="krum-scan-btn px-3 py-1.5 text-xs inline-flex items-center gap-1.5 shrink-0"
        title={t("scan_subtitle")}
        style={{
          opacity: isParsing ? 0.72 : 1,
          cursor: isParsing ? "wait" : "pointer",
        }}
      >
        {icon}
        <span>{t("scan_compact_btn")}</span>
        <input
          type="file"
          accept="image/*"
          aria-label={t("scan_file_aria")}
          onChange={onChange}
          disabled={isParsing}
          className="hidden"
        />
      </label>
    );
  }

  return (
    <label
      className="w-full cursor-pointer transition-colors flex items-center justify-center gap-2.5 px-4 py-3 text-center"
      style={{
        background: "var(--krum-surface)",
        border: "1.5px dashed var(--krum-border-strong)",
        borderRadius: "var(--krum-radius-md)",
        cursor: isParsing ? "wait" : "pointer",
      }}
    >
      <span
        className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
        style={{
          background: "var(--krum-accent-soft)",
          color: "var(--krum-accent)",
        }}
      >
        {icon}
      </span>
      <div className="text-left">
        <div className="text-xs font-bold" style={{ color: "var(--krum-ink)" }}>
          {t("scan_title")}
        </div>
        <div className="text-xs" style={{ color: "var(--krum-muted)" }}>
          {t("scan_subtitle")}
        </div>
      </div>
      <input
        type="file"
        accept="image/*"
        aria-label={t("scan_file_aria")}
        onChange={onChange}
        disabled={isParsing}
        className="hidden"
      />
    </label>
  );
}

function applyReceiptCharges(
  result: GeminiReceiptResult,
  props: Pick<
    ReceiptScannerProps,
    | "billName"
    | "onTaxDetected"
    | "onServiceDetected"
    | "onDiscountDetected"
    | "onOtherFeesDetected"
    | "onBillNameDetected"
  >
): void {
  if (result.tax > 0) props.onTaxDetected(result.tax);
  if (result.serviceCharge > 0) props.onServiceDetected(result.serviceCharge);
  if (result.discount > 0) props.onDiscountDetected(result.discount);

  if (result.otherFees && result.otherFees.length > 0) {
    const sum = result.otherFees.reduce((acc, fee) => acc + fee.amount, 0);
    if (sum > 0) props.onOtherFeesDetected(sum);
  }

  if (result.billName && !props.billName.trim()) {
    props.onBillNameDetected(result.billName);
  }
}

export default function ReceiptScanner(props: ReceiptScannerProps) {
  const { geminiApiKey, compact = false, onRequireSettings, onParsedItems, onNotify } = props;
  const { t } = useTranslation();
  const [isParsing, setIsParsing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<number | null>(null);
  const scanDialogRef = useRef<HTMLDialogElement>(null);

  const isModalOpen = isParsing || isSuccess || Boolean(error);

  const clearStageTimer = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => clearStageTimer, []);

  useEffect(() => {
    if (!previewUrl) return;
    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    const dialog = scanDialogRef.current;
    if (!dialog) return;
    if (isModalOpen && !dialog.open && typeof dialog.showModal === "function") {
      dialog.showModal();
    } else if (!isModalOpen && dialog.open) {
      dialog.close();
    }
  }, [isModalOpen]);

  // Safari fallback for closedby="any" light dismiss on error state
  useEffect(() => {
    const dialog = scanDialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => { pressedOutside = isOutside(e); };
    const onUp = (e: PointerEvent) => {
      if (!isParsing && pressedOutside && isOutside(e) && dialog.open) dialog.close();
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, [isParsing]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!geminiApiKey.trim()) {
      setError(t("scan_missing_key"));
      onRequireSettings();
      e.target.value = "";
      return;
    }

    setIsParsing(true);
    setIsSuccess(false);
    setError(null);
    setPreviewUrl(URL.createObjectURL(file));

    const stages = [t("scan_stage_1"), t("scan_stage_2"), t("scan_stage_3"), t("scan_stage_4")];
    let stageIdx = 0;
    setProgressText(stages[0]);
    setProgressPct(22);

    clearStageTimer();
    intervalRef.current = window.setInterval(() => {
      stageIdx = Math.min(stageIdx + 1, stages.length - 1);
      setProgressText(stages[stageIdx]);
      setProgressPct((stageIdx + 1) * 24);
    }, 1200);

    try {
      const result = await parseReceiptWithGemini(file, geminiApiKey.trim());
      clearStageTimer();

      if (result.items.length > 0) {
        setProgressPct(100);
        setProgressText(t("scan_done", { count: result.items.length }));
        setIsSuccess(true);
        onParsedItems(result.items);
        onNotify?.(t("scan_done", { count: result.items.length }));
        confetti({
          particleCount: 36,
          spread: 52,
          colors: ["#E85D3F", "#2E8B67", "#CC8B18", "#3B7DDD"],
        });
        await new Promise((resolve) => window.setTimeout(resolve, 1100));
      }

      applyReceiptCharges(result, props);
    } catch (err: unknown) {
      clearStageTimer();
      setError(err instanceof Error ? err.message : t("scan_error"));
    } finally {
      clearStageTimer();
      setIsParsing(false);
      setIsSuccess(false);
      setPreviewUrl(null);
      e.target.value = "";
    }
  };

  return (
    <>
      <ScanTrigger compact={compact} isParsing={isParsing} onChange={handleFileChange} />
      <ReceiptScanDialog
        dialogRef={scanDialogRef}
        isParsing={isParsing}
        isSuccess={isSuccess}
        error={error}
        previewUrl={previewUrl}
        progressText={progressText}
        progressPct={progressPct}
        onDismissError={() => setError(null)}
      />
    </>
  );
}
