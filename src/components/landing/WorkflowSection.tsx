import { useState } from "react";
import {
  ScanText,
  Check,
  MessageSquare,
  QrCode,
  Image as ImageIcon,
  Pause,
  Play,
} from "lucide-react";
import { useTranslation } from "react-i18next";

function ScanStageVisual() {
  return (
    <div
      className="krum-mini-stage h-40 p-4 flex items-center justify-center relative overflow-hidden"
      aria-hidden="true"
    >
      <div
        className="w-full max-w-[208px] rounded-xl px-3.5 py-3 flex flex-col gap-1.5 relative overflow-hidden"
        style={{
          background: "var(--krum-surface)",
          border: "1px solid var(--krum-border)",
          boxShadow: "0 6px 18px rgba(26, 26, 26, 0.05)",
        }}
      >
        <div
          className="flex items-center justify-between pb-1.5 mb-0.5 text-[10px] font-bold"
          style={{
            borderBottom: "1px dashed var(--krum-border)",
            color: "var(--krum-muted)",
          }}
        >
          <span>SATE SENAYAN</span>
          <span
            className="krum-wf-ai-pill inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px]"
            style={{
              background: "var(--krum-accent-soft)",
              color: "var(--krum-accent)",
            }}
          >
            <ScanText className="size-2.5" />
            AI
          </span>
        </div>
        <div className="krum-wf-scan-row-1 flex items-center justify-between text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1">
            <Check
              className="size-2.5 shrink-0 krum-wf-check-1"
              style={{ color: "var(--krum-success-fg)" }}
            />
            <span>Bakmi Ayam</span>
          </span>
          <span className="krum-mono">45.000</span>
        </div>
        <div className="krum-wf-scan-row-2 flex items-center justify-between text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1">
            <Check
              className="size-2.5 shrink-0 krum-wf-check-2"
              style={{ color: "var(--krum-success-fg)" }}
            />
            <span>Es Kopi ×2</span>
          </span>
          <span className="krum-mono">56.000</span>
        </div>
        <div
          className="krum-wf-scan-row-3 flex items-center justify-between text-[10px]"
          style={{ color: "var(--krum-muted)" }}
        >
          <span className="inline-flex items-center gap-1">
            <Check
              className="size-2.5 shrink-0 krum-wf-check-3"
              style={{ color: "var(--krum-success-fg)" }}
            />
            <span>PB1 10%</span>
          </span>
          <span className="krum-mono">13.300</span>
        </div>
        <div className="krum-wf-scan-beam">
          <div className="krum-wf-scan-beam-wash" />
          <div className="krum-wf-scan-beam-line" />
        </div>
      </div>
    </div>
  );
}

function CanvasStageVisual() {
  return (
    <div
      className="krum-mini-stage krum-canvas-bg h-40 p-4 flex items-center justify-center relative overflow-hidden"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 240 120"
        className="w-full max-w-[230px] h-full"
        aria-hidden="true"
      >
        <path
          d="M140 60 C106 60, 106 32, 66 32"
          fill="none"
          stroke="#E85D3F"
          strokeWidth="2"
          strokeDasharray="3 4"
          strokeOpacity="0.22"
          strokeLinecap="round"
        />
        <path
          d="M140 60 C106 60, 106 88, 66 88"
          fill="none"
          stroke="#2E8B67"
          strokeWidth="2"
          strokeDasharray="3 4"
          strokeOpacity="0.22"
          strokeLinecap="round"
        />

        <path
          d="M140 60 C106 60, 106 32, 66 32"
          pathLength={100}
          className="krum-wf-tether-1"
          fill="none"
          stroke="#E85D3F"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M140 60 C106 60, 106 88, 66 88"
          pathLength={100}
          className="krum-wf-tether-2"
          fill="none"
          stroke="#2E8B67"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle
          cx="102"
          cy="45"
          r="4"
          fill="#FFFFFF"
          stroke="#E85D3F"
          strokeWidth="2"
          className="krum-wf-svg-scale krum-wf-bead-1"
        />
        <circle
          cx="102"
          cy="75"
          r="4"
          fill="#FFFFFF"
          stroke="#2E8B67"
          strokeWidth="2"
          className="krum-wf-svg-scale krum-wf-bead-2"
        />

        <g transform="translate(8, 16)">
          <g className="krum-wf-svg-scale krum-wf-node-1">
            <rect width="62" height="32" rx="16" fill="#FFFFFF" stroke="#E85D3F" strokeWidth="1.5" />
            <text x="31" y="20" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1A1A1A">
              🦊 Siti
            </text>
          </g>
        </g>

        <g transform="translate(8, 72)">
          <g className="krum-wf-svg-scale krum-wf-node-2">
            <rect width="62" height="32" rx="16" fill="#FFFFFF" stroke="#2E8B67" strokeWidth="1.5" />
            <text x="31" y="20" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1A1A1A">
              🐼 Budi
            </text>
          </g>
        </g>

        <g transform="translate(136, 40)">
          <g className="krum-wf-svg-scale krum-wf-item-node">
            <rect width="94" height="40" rx="14" fill="#FFFFFF" stroke="#D4D1C8" strokeWidth="1.2" />
            <text x="47" y="18" textAnchor="middle" fontSize="10" fontWeight="800" fill="#1A1A1A">
              Bakmi Ayam
            </text>
            <text x="47" y="31" textAnchor="middle" fontSize="9" fontWeight="600" fill="#6D6C67">
              Rp45.000
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}

function ShareStageVisual() {
  return (
    <div
      className="krum-mini-stage h-40 p-4 flex flex-col items-center justify-center gap-2.5 overflow-hidden"
      aria-hidden="true"
    >
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <span
          className="krum-wf-pill-1 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold"
          style={{
            background: "var(--krum-accent)",
            color: "#FFFFFF",
          }}
        >
          <ImageIcon className="size-3" />
          JPEG HD
        </span>
        <span
          className="krum-wf-pill-2 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold"
          style={{
            background: "var(--krum-surface)",
            border: "1px solid var(--krum-border)",
            color: "var(--krum-ink)",
          }}
        >
          <MessageSquare className="size-3" />
          WhatsApp
        </span>
        <span
          className="krum-wf-pill-3 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold"
          style={{
            background: "var(--krum-surface)",
            border: "1px solid var(--krum-border)",
            color: "var(--krum-ink)",
          }}
        >
          <QrCode className="size-3" />
          QR #S
        </span>
      </div>

      <div
        className="krum-wf-toast inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold"
        style={{
          background: "var(--krum-success-bg)",
          color: "var(--krum-success-fg)",
        }}
      >
        <Check className="size-3 krum-wf-toast-check" />
        <span className="krum-mono">1234567890</span>
      </div>
    </div>
  );
}

export default function WorkflowSection() {
  const { t } = useTranslation();
  const [isPaused, setIsPaused] = useState(false);

  const steps = [
    {
      num: "01",
      title: t("workflow_1_title"),
      desc: t("workflow_1_desc"),
      visual: <ScanStageVisual />,
    },
    {
      num: "02",
      title: t("workflow_2_title"),
      desc: t("workflow_2_desc"),
      visual: <CanvasStageVisual />,
    },
    {
      num: "03",
      title: t("workflow_3_title"),
      desc: t("workflow_3_desc"),
      visual: <ShareStageVisual />,
    },
  ];

  return (
    <section
      id="cara-kerja"
      aria-labelledby="workflow-heading"
      className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10 krum-reveal">
        <div className="max-w-2xl">
          <p
            className="krum-mono text-xs font-bold tracking-[0.14em] mb-3"
            style={{ color: "var(--krum-accent)" }}
          >
            {t("workflow_eyebrow")}
          </p>
          <h2
            id="workflow-heading"
            className="krum-landing-h2 font-extrabold"
            style={{ color: "var(--krum-ink)" }}
          >
            {t("workflow_title_prefix")}
            <span className="krum-serif italic font-normal">
              {t("workflow_title_serif")}
            </span>
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setIsPaused((prev) => !prev)}
          className="krum-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 shrink-0"
        >
          {isPaused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
          <span>{t(isPaused ? "workflow_play_motion" : "workflow_pause_motion")}</span>
        </button>
      </div>

      <ol
        className="krum-workflow-list grid grid-cols-1 md:grid-cols-3 gap-5 list-none p-0 m-0"
        data-paused={isPaused ? "true" : undefined}
      >
        {steps.map((step) => (
          <li
            key={step.num}
            className="krum-card krum-reveal p-5 sm:p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <span
                className="krum-mono text-xs font-bold"
                style={{ color: "var(--krum-accent)" }}
              >
                {step.num}
              </span>
            </div>

            {step.visual}

            <div className="flex flex-col gap-1.5">
              <h3
                className="text-base font-extrabold tracking-tight"
                style={{ color: "var(--krum-ink)" }}
              >
                {step.title}
              </h3>
              <p
                className="text-xs sm:text-[13px] leading-relaxed"
                style={{ color: "var(--krum-muted)" }}
              >
                {step.desc}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
