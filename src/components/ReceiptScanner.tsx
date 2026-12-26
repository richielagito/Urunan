import React, { useState, useRef, useEffect, useCallback } from "react";
import { Camera, Loader2 } from "lucide-react";
import confetti from "canvas-confetti";
import { useTranslation } from "react-i18next";
import {
  parseReceiptWithGemini,
  type GeminiReceiptResult,
  type ParsedItem,
} from "@/lib/gemini";
import ScanStatusToast, { type ScanToastStatus } from "@/components/ScanStatusToast";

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
        aria-busy={isParsing}
        style={{
          opacity: isParsing ? 0.78 : 1,
          cursor: isParsing ? "wait" : "pointer",
        }}
      >
        {icon}
        <span>{isParsing ? t("scan_compact_busy") : t("scan_compact_btn")}</span>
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
      aria-busy={isParsing}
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
          {isParsing ? t("scan_compact_busy") : t("scan_title")}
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

  const [status, setStatus] = useState<ScanToastStatus>("idle");
  const [progressText, setProgressText] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stageTimerRef = useRef<number | null>(null);
  const elapsedTimerRef = useRef<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const isParsing = status === "scanning";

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

  const handleDismiss = useCallback(() => {
    setError(null);
    setStatus((prev) => (prev === "scanning" ? prev : "idle"));
  }, []);

  const handleCancel = useCallback(() => {
    const controller = abortControllerRef.current;
    abortControllerRef.current = null;
    controller?.abort();
    clearTimers();
    updatePreviewUrl(null);
    setElapsedSec(0);
    setProgressPct(0);
    setProgressText("");
    setError(null);
    setStatus("idle");
    onNotify?.(t("scan_cancelled"));
  }, [clearTimers, onNotify, t, updatePreviewUrl]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!geminiApiKey.trim()) {
      setError(t("scan_missing_key"));
      setStatus("error");
      onRequireSettings();
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    clearTimers();
    setError(null);
    setElapsedSec(0);
    setStatus("scanning");
    updatePreviewUrl(URL.createObjectURL(file));

    const stages = [t("scan_stage_1"), t("scan_stage_2"), t("scan_stage_3"), t("scan_stage_4")];
    let stageIdx = 0;
    setProgressText(stages[0]);
    setProgressPct(22);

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
        setProgressPct(100);
        setProgressText(doneText);
        setStatus("success");
        onParsedItems(result.items);
        confetti({
          particleCount: 36,
          spread: 52,
          colors: ["#E85D3F", "#2E8B67", "#CC8B18", "#3B7DDD"],
        });
      } else {
        setStatus("idle");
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
      setError(err instanceof Error ? err.message : t("scan_error"));
      setStatus("error");
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        clearTimers();
        updatePreviewUrl(null);
      }
    }
  };

  return (
    <>
      <ScanTrigger compact={compact} isParsing={isParsing} onChange={handleFileChange} />
      <ScanStatusToast
        status={status}
        previewUrl={previewUrl}
        progressText={progressText}
        progressPct={progressPct}
        elapsedSec={elapsedSec}
        error={error}
        onCancel={handleCancel}
        onDismiss={handleDismiss}
      />
    </>
  );
}
