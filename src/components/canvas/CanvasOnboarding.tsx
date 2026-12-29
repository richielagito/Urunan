import { ArrowRight, Receipt, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import KrumLogo from "@/components/KrumLogo";

interface CanvasEmptyOnboardingProps {
  onStartAddItem?: () => void;
  onStartAddCrew?: () => void;
  onLoadSampleBill?: () => void;
}

export function CanvasEmptyOnboarding({
  onStartAddItem,
  onStartAddCrew,
  onLoadSampleBill,
}: CanvasEmptyOnboardingProps) {
  const { t } = useTranslation();

  const steps = [
    {
      num: "1",
      title: t("onboarding_step_1_title"),
      desc: t("onboarding_step_1_desc"),
    },
    {
      num: "2",
      title: t("onboarding_step_2_title"),
      desc: t("onboarding_step_2_desc"),
    },
    {
      num: "3",
      title: t("onboarding_step_3_title"),
      desc: t("onboarding_step_3_desc"),
    },
  ];

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center p-4 overflow-y-auto pointer-events-none">
      <div className="krum-card-float krum-onboarding-card w-full max-w-[440px] p-5 sm:p-6 flex flex-col items-center text-center gap-4 pointer-events-auto my-auto">
        <div className="flex flex-col items-center gap-2.5">
          <KrumLogo size={26} showWordmark={false} />
          <span
            className="text-[11px] font-bold uppercase tracking-[0.08em]"
            style={{ color: "var(--krum-accent)" }}
          >
            {t("onboarding_eyebrow")}
          </span>
          <h2
            className="text-xl sm:text-[26px] font-extrabold tracking-tight leading-tight text-balance"
            style={{ color: "var(--krum-ink)" }}
          >
            <span>{t("onboarding_title_prefix")}</span>{" "}
            <span className="krum-serif italic font-normal block sm:inline">
              {t("onboarding_title_serif")}
            </span>
          </h2>
        </div>

        <ol className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2 text-left m-0 p-0 list-none">
          {steps.map((step) => (
            <li key={step.num} className="krum-onboarding-step">
              <span
                className="w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-extrabold shrink-0"
                style={{
                  background: "var(--krum-accent-soft)",
                  color: "var(--krum-accent)",
                }}
                aria-hidden="true"
              >
                {step.num}
              </span>
              <div className="min-w-0 flex flex-col">
                <span
                  className="text-xs font-bold leading-snug"
                  style={{ color: "var(--krum-ink)" }}
                >
                  {step.title}
                </span>
                <span
                  className="text-[11px] leading-snug"
                  style={{ color: "var(--krum-muted)" }}
                >
                  {step.desc}
                </span>
              </div>
            </li>
          ))}
        </ol>

        {(onStartAddItem || onStartAddCrew) && (
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
            {onStartAddItem && (
              <button
                type="button"
                onClick={onStartAddItem}
                className="krum-btn-primary h-[var(--krum-control-h)] px-4 text-xs inline-flex items-center justify-center gap-1.5"
              >
                <Receipt className="size-4 shrink-0" />
                <span>{t("onboarding_cta_items")}</span>
              </button>
            )}
            {onStartAddCrew && (
              <button
                type="button"
                onClick={onStartAddCrew}
                className="krum-btn-secondary h-[var(--krum-control-h)] px-4 text-xs inline-flex items-center justify-center gap-1.5"
              >
                <Users className="size-4 shrink-0" />
                <span>{t("onboarding_cta_crew")}</span>
              </button>
            )}
          </div>
        )}

        {onLoadSampleBill && (
          <div
            className="w-full pt-3 flex flex-wrap items-center justify-center gap-1.5 text-xs"
            style={{
              borderTop: "1px solid var(--krum-border)",
              color: "var(--krum-muted)",
            }}
          >
            <span>{t("onboarding_sample_prefix")}</span>
            <button
              type="button"
              onClick={onLoadSampleBill}
              className="bg-transparent border-0 p-0 font-bold underline underline-offset-2 cursor-pointer"
              style={{ color: "var(--krum-accent)" }}
            >
              {t("onboarding_sample_cta")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface CanvasNextStepBannerProps {
  mode: "need-crew" | "need-items";
  count: number;
  onAction: () => void;
}

export function CanvasNextStepBanner({
  mode,
  count,
  onAction,
}: CanvasNextStepBannerProps) {
  const { t } = useTranslation();

  const message =
    mode === "need-crew"
      ? t("canvas_next_add_crew", { count })
      : t("canvas_next_add_items", { count });
  const ctaLabel =
    mode === "need-crew"
      ? t("next_step_add_crew_cta")
      : t("next_step_add_items_cta");

  return (
    <div className="absolute bottom-3 left-3 right-3 sm:right-auto z-20 pointer-events-auto max-w-[min(520px,calc(100%-24px))]">
      <div
        className="krum-card-float px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
        style={{ borderRadius: 16 }}
      >
        <span className="font-semibold leading-snug" style={{ color: "var(--krum-ink)" }}>
          {message}
        </span>
        <button
          type="button"
          onClick={onAction}
          className="krum-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
        >
          <span>{ctaLabel}</span>
          <ArrowRight className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
