import React, { useState, useRef, useEffect, useCallback } from "react";
import { AlertCircle, Camera, Check, RotateCcw } from "lucide-react";
import confetti from "canvas-confetti";
import { useTranslation } from "react-i18next";
import {
  parseReceiptWithGemini,
  type GeminiReceiptResult,
  type ParsedItem,
} from "@/lib/gemini";

export type ScanStatus = "idle" | "scanning" | "success" | "error";

interface ReceiptScannerProps {
  geminiApiKey: string;
  billName: string;
  onRequireSettings: () => void;
  onParsedItems: (items: ParsedItem[]) => void;
  onTaxDetected: (value: number) => void;
  onServiceDetected: (value: number) => void;
  onDiscountDetected: (value: number) => void;
  onOtherFeesDetected: (value: number) => void;
  onBillNameDetected: (value: string) => void;
  onNotify?: (message: string) => void;
  renderIdle?: (scanTrigger: React.ReactNode) => React.ReactNode;
}

const SUCCESS_RETURN_MS = 2200;

interface ScanProgressViewProps {
  previewUrl: string | null;
  progressText: string;
  progressPct: number;
  elapsedSec: number;
  onCancel: () => void;
}

function ScanProgressView({
  previewUrl,
  progressText,
  progressPct,
  elapsedSec,
  onCancel,
}: ScanProgressViewProps) {
  const { t } = useTranslation();
  const clampedScale = Math.max(0.08, Math.min(1, progressPct / 100));

  return (
    <div key="scanning" className="krum-scan-stage-in relative flex flex-col gap-3">
      <div className="krum-scan-card-ambient" aria-hidden="true" />

      <div className="relative flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="krum-scan-dot" aria-hidden="true" />
          <h3
            className="text-xs font-extrabold tracking-tight truncate"
            style={{ color: "var(--krum-ink)" }}
          >
            {t("scan_toast_title")}
          </h3>
          {elapsedSec >= 3 && (
            <span
              className="krum-mono text-[11px] font-semibold px-1.5 py-0.5 rounded-full shrink-0"
              style={{
                background: "var(--krum-surface)",
                border: "1px solid var(--krum-border)",
                color: "var(--krum-muted)",
              }}
            >
              {t("scan_elapsed_sec", { sec: elapsedSec })}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onCancel}
          aria-label={t("scan_cancel_aria")}
          className="krum-btn-secondary px-2.5 py-1 text-xs shrink-0"
        >
          {t("cancel_btn")}
        </button>
      </div>

      <div className="relative flex items-center gap-3">
        <div
          className="relative w-[52px] h-[68px] rounded-xl overflow-hidden border shrink-0 flex items-center justify-center"
          style={{
            borderColor: "color-mix(in srgb, var(--krum-accent) 42%, var(--krum-border-strong))",
            background: "var(--krum-surface)",
          }}
        >
          {previewUrl ? (
            <>
              <img
                src={previewUrl}
                alt="Receipt preview"
                className="w-full h-full object-cover"
              />
              <div className="krum-scan-card-laser" aria-hidden="true" />
            </>
          ) : (
            <Camera className="size-5" style={{ color: "var(--krum-accent)" }} />
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <div
            className="text-xs font-bold truncate"
            style={{ color: "var(--krum-accent)" }}
          >
            {progressText || t("scan_stage_1")}
          </div>

          <div
            className="w-full h-1.5 rounded-full overflow-hidden"
            style={{
              background: "color-mix(in srgb, var(--krum-accent) 14%, var(--krum-surface))",
            }}
          >
            <div
              className="h-full w-full rounded-full origin-left transition-transform duration-300"
              style={{
                transform: `scaleX(${clampedScale})`,
                background: "var(--krum-accent)",
              }}
            />
          </div>

          <p className="text-[11px] truncate" style={{ color: "var(--krum-muted)" }}>
            {t("scan_toast_nonblocking")}
          </p>
        </div>
      </div>
    </div>
  );
}

interface ScanSuccessViewProps {
  progressText: string;
  onReturnIdle: () => void;
}

function ScanSuccessView({ progressText, onReturnIdle }: ScanSuccessViewProps) {
  const { t } = useTranslation();

  return (
    <div
      key="success"
      className="krum-scan-stage-in flex flex-col items-center justify-center text-center gap-2 py-2.5"
    >
      <span
        className="krum-scan-success-pop w-11 h-11 rounded-full inline-flex items-center justify-center"
        style={{
          background: "var(--krum-success-fg)",
          color: "#FFFFFF",
        }}
      >
        <Check className="size-5" strokeWidth={2.6} />
      </span>

      <div className="flex flex-col gap-0.5">
        <h3
          className="text-sm font-extrabold tracking-tight"
          style={{ color: "var(--krum-success-fg)" }}
        >
          {t("scan_modal_success_title")}
        </h3>
        <p className="text-xs font-medium" style={{ color: "var(--krum-muted)" }}>
          {progressText}
        </p>
      </div>

      <button
        type="button"
        onClick={onReturnIdle}
        className="krum-btn-secondary px-3 py-1 text-xs mt-0.5"
      >
        {t("scan_add_more_btn")}
      </button>
    </div>
  );
}

interface ScanErrorViewProps {
  error: string;
  onRetry: () => void;
  onBack: () => void;
}

function ScanErrorView({ error, onRetry, onBack }: ScanErrorViewProps) {
  const { t } = useTranslation();

  return (
    <div key="error" className="krum-scan-stage-in flex flex-col gap-2.5 py-0.5">
      <div className="flex items-start gap-2.5">
        <span
          className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 mt-0.5"
          style={{
            background: "var(--krum-surface)",
            color: "var(--krum-danger-fg)",
            border: "1px solid color-mix(in srgb, var(--krum-danger-fg) 22%, transparent)",
          }}
        >
          <AlertCircle className="size-4.5" />
        </span>

        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
          <h3
            className="text-xs font-extrabold tracking-tight"
            style={{ color: "var(--krum-danger-fg)" }}
          >
            {t("scan_modal_error_title")}
          </h3>
          <p
            className="text-xs leading-relaxed break-words"
            style={{ color: "var(--krum-ink)" }}
          >
            {error}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onBack}
          className="krum-btn-secondary px-3 py-1.5 text-xs"
        >
          {t("scan_back_btn")}
        </button>
        <button
          type="button"
          onClick={onRetry}
          className="krum-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
        >
          <RotateCcw className="size-3.5" />
          <span>{t("scan_retry_btn")}</span>
        </button>
      </div>
    </div>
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

function getLiveMessage(
  status: ScanStatus,
  progressText: string,
  error: string | null,
  t: (key: string) => string
): string {
  if (status === "scanning") return progressText || t("scan_toast_title");
  if (status === "success") return progressText || t("scan_modal_success_title");
  if (status === "error") return error || t("scan_modal_error_title");
  return "";
}

export default function ReceiptScanner(props: ReceiptScannerProps) {
  const { geminiApiKey, onRequireSettings, onParsedItems, onNotify, renderIdle } = props;
  const { t } = useTranslation();

  const [status, setStatus] = useState<ScanStatus>("idle");
  const [progressText, setProgressText] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stageTimerRef = useRef<number | null>(null);
  const elapsedTimerRef = useRef<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const clearTimers = useCallback(() => {
    if (stageTimerRef.current !== null) {
      window.clearInterval(stageTimerRef.current);
      stageTimerRef.current = null;
    }
    if (elapsedTimerRef.current !== null) {
      window.clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
  }, []);

  const updatePreviewUrl = useCallback((nextUrl: string | null) => {
    if (previewUrlRef.current && previewUrlRef.current !== nextUrl) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    previewUrlRef.current = nextUrl;
    setPreviewUrl(nextUrl);
  }, []);

  const transitionTo = useCallback((updateFn: () => void) => {
    const scopeEl = cardRef.current as
      | (HTMLDivElement & {
          startViewTransition?: (cb: () => Promise<void> | void) => {
            ready: Promise<void>;
          };
        })
      | null;
    const startVT = scopeEl?.startViewTransition;
    const supportsScopedTransition =
      typeof Element !== "undefined" &&
      "startViewTransition" in Element.prototype &&
      typeof startVT === "function";

    if (supportsScopedTransition && scopeEl && startVT) {
      const transition = startVT.call(
        scopeEl,
        () =>
          new Promise<void>((resolve) => {
            updateFn();
            window.requestAnimationFrame(() => resolve());
          })
      );
      transition.ready.catch(() => {});
      return;
    }

    updateFn();
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      abortControllerRef.current?.abort();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, [clearTimers]);

  useEffect(() => {
    if (status !== "success") return;
    const timerId = window.setTimeout(() => {
      transitionTo(() => {
        setStatus("idle");
        setProgressPct(0);
        setProgressText("");
      });
    }, SUCCESS_RETURN_MS);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [status, transitionTo]);

  const handleReturnIdle = useCallback(() => {
    transitionTo(() => {
      setError(null);
      setProgressPct(0);
      setProgressText("");
      setStatus("idle");
    });
  }, [transitionTo]);

  const handleCancel = useCallback(() => {
    const controller = abortControllerRef.current;
    abortControllerRef.current = null;
    controller?.abort();
    clearTimers();
    updatePreviewUrl(null);
    transitionTo(() => {
      setElapsedSec(0);
      setProgressPct(0);
      setProgressText("");
      setError(null);
      setStatus("idle");
    });
    onNotify?.(t("scan_cancelled"));
  }, [clearTimers, onNotify, t, transitionTo, updatePreviewUrl]);

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!geminiApiKey.trim()) {
      transitionTo(() => {
        setError(t("scan_missing_key"));
        setStatus("error");
      });
      onRequireSettings();
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    clearTimers();
    const stages = [t("scan_stage_1"), t("scan_stage_2"), t("scan_stage_3"), t("scan_stage_4")];
    let stageIdx = 0;

    const nextPreview = URL.createObjectURL(file);
    transitionTo(() => {
      setError(null);
      setElapsedSec(0);
      setProgressText(stages[0]);
      setProgressPct(22);
      updatePreviewUrl(nextPreview);
      setStatus("scanning");
    });

    stageTimerRef.current = window.setInterval(() => {
      stageIdx = Math.min(stageIdx + 1, stages.length - 1);
      setProgressText(stages[stageIdx]);
      setProgressPct((stageIdx + 1) * 24);
    }, 1800);

    const startedAt = Date.now();
    elapsedTimerRef.current = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);

    try {
      const result = await parseReceiptWithGemini(file, geminiApiKey.trim(), controller.signal);
      if (controller.signal.aborted) return;

      clearTimers();
      updatePreviewUrl(null);

      if (result.items.length > 0) {
        const doneText = t("scan_done", { count: result.items.length });
        onParsedItems(result.items);
        onNotify?.(doneText);
        transitionTo(() => {
          setProgressPct(100);
          setProgressText(doneText);
          setStatus("success");
        });
        confetti({
          particleCount: 36,
          spread: 52,
          colors: ["#E85D3F", "#2E8B67", "#CC8B18", "#3B7DDD"],
        });
      } else {
        transitionTo(() => {
          setProgressPct(0);
          setProgressText("");
          setStatus("idle");
        });
      }

      applyReceiptCharges(result, props);
    } catch (err: unknown) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === "AbortError")
      ) {
        return;
      }
      clearTimers();
      updatePreviewUrl(null);
      transitionTo(() => {
        setError(err instanceof Error ? err.message : t("scan_error"));
        setStatus("error");
      });
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        clearTimers();
        updatePreviewUrl(null);
      }
    }
  };

  const scanTrigger = (
    <button
      type="button"
      onClick={openFilePicker}
      className="krum-scan-btn px-3 py-1.5 text-xs inline-flex items-center gap-1.5 shrink-0"
      title={t("scan_subtitle")}
      disabled={status === "scanning"}
    >
      <Camera className="size-3.5" />
      <span>{t("scan_compact_btn")}</span>
    </button>
  );

  const liveMessage = getLiveMessage(status, progressText, error, t);

  return (
    <div
      ref={cardRef}
      className="krum-add-item-card"
      data-scan-status={status}
    >
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        aria-label={t("scan_file_aria")}
        onChange={handleFileChange}
        disabled={status === "scanning"}
        className="hidden"
      />

      {status === "scanning" ? (
        <ScanProgressView
          previewUrl={previewUrl}
          progressText={progressText}
          progressPct={progressPct}
          elapsedSec={elapsedSec}
          onCancel={handleCancel}
        />
      ) : status === "success" ? (
        <ScanSuccessView
          progressText={progressText}
          onReturnIdle={handleReturnIdle}
        />
      ) : status === "error" ? (
        <ScanErrorView
          error={error ?? t("scan_error")}
          onRetry={openFilePicker}
          onBack={handleReturnIdle}
        />
      ) : (
        <div key="idle" className="krum-scan-stage-in">
          {renderIdle ? renderIdle(scanTrigger) : scanTrigger}
        </div>
      )}
    </div>
  );
}
