import React, { useState, useRef, useEffect } from "react";
import { Camera, Check } from "lucide-react";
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

export default function ReceiptScanner({
  geminiApiKey,
  billName,
  compact = false,
  onRequireSettings,
  onParsedItems,
  onTaxDetected,
  onServiceDetected,
  onDiscountDetected,
  onOtherFeesDetected,
  onBillNameDetected,
  onNotify,
}: ReceiptScannerProps) {
  const { t } = useTranslation();
  const [isParsing, setIsParsing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
      }
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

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

    const url = URL.createObjectURL(file);
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = url;
    setPreviewUrl(url);

    const stages = [
      t("scan_stage_1"),
      t("scan_stage_2"),
      t("scan_stage_3"),
      t("scan_stage_4"),
    ];
    let stageIdx = 0;
    setProgressText(stages[0]);
    setProgressPct(22);

    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
    }
    intervalRef.current = window.setInterval(() => {
      stageIdx = Math.min(stageIdx + 1, stages.length - 1);
      setProgressText(stages[stageIdx]);
      setProgressPct((stageIdx + 1) * 24);
    }, 1200);

    try {
      const result: GeminiReceiptResult = await parseReceiptWithGemini(
        file,
        geminiApiKey.trim()
      );
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }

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

      if (result.tax > 0) onTaxDetected(result.tax);
      if (result.serviceCharge > 0) onServiceDetected(result.serviceCharge);
      if (result.discount > 0) onDiscountDetected(result.discount);

      if (result.otherFees && result.otherFees.length > 0) {
        const sum = result.otherFees.reduce((acc, fee) => acc + fee.amount, 0);
        if (sum > 0) onOtherFeesDetected(sum);
      }

      if (result.billName && !billName.trim()) {
        onBillNameDetected(result.billName);
      }
    } catch (err: unknown) {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      const message = err instanceof Error ? err.message : t("scan_error");
      setError(message);
    } finally {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setIsParsing(false);
      setIsSuccess(false);
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
      setPreviewUrl(null);
      e.target.value = "";
    }
  };

  if (compact && !isParsing && !isSuccess && !error) {
    return (
      <label
        className="krum-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        style={{
          background: "var(--krum-accent-soft)",
          borderColor: "transparent",
          color: "var(--krum-accent)",
        }}
        title={t("scan_subtitle")}
      >
        <Camera className="size-3.5" />
        <span>{t("scan_compact_btn")}</span>
        <input
          type="file"
          accept="image/*"
          aria-label={t("scan_file_aria")}
          onChange={handleFileChange}
          disabled={isParsing}
          className="hidden"
        />
      </label>
    );
  }

  return (
    <div className="flex flex-col gap-2 w-full">
      <label
        className="w-full cursor-pointer transition-colors flex flex-col items-center justify-center gap-2 px-4 py-3 text-center"
        style={{
          background: isSuccess ? "var(--krum-success-bg)" : "var(--krum-surface)",
          border: `1.5px dashed ${
            isSuccess
              ? "var(--krum-success-fg)"
              : isParsing
                ? "var(--krum-accent)"
                : "var(--krum-border-strong)"
          }`,
          borderRadius: "var(--krum-radius-md)",
          cursor: isParsing ? "wait" : "pointer",
        }}
      >
        {!isParsing && !isSuccess ? (
          <div className="flex items-center gap-2.5">
            <span
              className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
              style={{
                background: "var(--krum-accent-soft)",
                color: "var(--krum-accent)",
              }}
            >
              <Camera className="size-4" />
            </span>
            <div className="text-left">
              <div className="text-xs font-bold" style={{ color: "var(--krum-ink)" }}>
                {t("scan_title")}
              </div>
              <div className="text-xs" style={{ color: "var(--krum-muted)" }}>
                {t("scan_subtitle")}
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center gap-2.5 py-1">
            {previewUrl && (
              <div
                className="relative w-20 h-28 rounded-xl overflow-hidden border"
                style={{ borderColor: "var(--krum-border)" }}
              >
                <img
                  src={previewUrl}
                  alt="Receipt preview"
                  className="w-full h-full object-cover opacity-80"
                />
                {!isSuccess && (
                  <div
                    className="krum-scan-shimmer absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to bottom, transparent 0%, rgba(232,93,63,0.42) 50%, transparent 100%)",
                    }}
                  />
                )}
              </div>
            )}

            {isSuccess ? (
              <div
                className="inline-flex items-center gap-1.5 text-xs font-bold"
                style={{ color: "var(--krum-success-fg)" }}
              >
                <Check className="size-4" />
                <span>{progressText}</span>
              </div>
            ) : (
              <div className="w-full max-w-[220px] flex flex-col items-center gap-1.5">
                <span className="text-xs font-semibold" style={{ color: "var(--krum-accent)" }}>
                  {progressText}
                </span>
                <div
                  className="w-full h-1.5 rounded-full overflow-hidden"
                  style={{ background: "var(--krum-surface-subtle)" }}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-300"
                    style={{
                      width: `${progressPct}%`,
                      background: "var(--krum-accent)",
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        <input
          type="file"
          accept="image/*"
          aria-label={t("scan_file_aria")}
          onChange={handleFileChange}
          disabled={isParsing}
          className="hidden"
        />
      </label>

      {error && (
        <div
          className="px-3 py-2 text-xs font-medium rounded-xl flex items-center justify-between gap-2"
          style={{
            background: "var(--krum-danger-bg)",
            color: "var(--krum-danger-fg)",
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="bg-transparent border-0 cursor-pointer font-bold shrink-0"
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
