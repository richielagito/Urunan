import { Link } from "react-router-dom";
import { ArrowRight, Pointer, ScanText, ShieldCheck, Share2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { createStarterBill } from "@/hooks/useKrumStore";
import { calculateSplit } from "@/lib/splitMath";
import KrumLogo, { KrumWordmark } from "@/components/KrumLogo";
import LanguageToggle from "@/components/LanguageToggle";
import ShareRecapCard from "@/components/ShareRecapCard";

const SAMPLE_BILL = createStarterBill();
const SAMPLE_SPLIT = calculateSplit(SAMPLE_BILL);

export default function LandingPage() {
  const { t } = useTranslation();

  const features = [
    { icon: Pointer, title: t("feat_1_title"), desc: t("feat_1_desc") },
    { icon: ScanText, title: t("feat_2_title"), desc: t("feat_2_desc") },
    { icon: ShieldCheck, title: t("feat_3_title"), desc: t("feat_3_desc") },
    { icon: Share2, title: t("feat_4_title"), desc: t("feat_4_desc") },
  ];

  return (
    <div className="min-h-dvh krum-canvas-bg flex flex-col">
      {/* Top Bar */}
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-2 flex items-center justify-between gap-3">
        <KrumLogo size={32} />
        <div className="flex items-center gap-2.5">
          <LanguageToggle />
          <Link
            to="/app"
            className="krum-btn-secondary px-4 py-2 text-xs inline-flex items-center no-underline"
          >
            {t("landing_open_app")}
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-16 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-12 items-center">
          {/* Hero Text */}
          <div className="flex flex-col items-start gap-6">
            <span
              className="text-xs font-semibold px-3 py-1 rounded-full border"
              style={{
                background: "var(--krum-surface)",
                borderColor: "var(--krum-border)",
                color: "var(--krum-muted)",
              }}
            >
              {t("landing_badge")}
            </span>

            <div className="flex flex-col gap-3">
              <h1
                className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.06]"
                style={{ color: "var(--krum-ink)" }}
              >
                {t("landing_title_prefix")}
                <span className="krum-serif italic font-normal">
                  {t("landing_title_serif")}
                </span>
              </h1>

              <p
                className="krum-serif italic text-lg flex flex-wrap items-center gap-2"
                style={{ color: "var(--krum-muted)" }}
              >
                <strong
                  className="not-italic font-sans text-sm font-bold inline-flex items-center"
                  style={{ color: "var(--krum-ink)" }}
                >
                  <span>/</span>
                  <KrumWordmark
                    className="not-italic text-sm"
                    style={{ color: "var(--krum-ink)" }}
                  />
                  <span>/</span>
                </strong>
                <span>({t("dict_pos")})</span>
                <span>— {t("dict_meaning")}</span>
              </p>
            </div>

            <p
              className="text-base leading-relaxed max-w-xl"
              style={{ color: "var(--krum-muted)" }}
            >
              {t("landing_desc")}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/app"
                className="krum-btn-primary px-6 py-3.5 text-sm inline-flex items-center gap-1.5 no-underline"
              >
                <span>{t("landing_cta_prefix")}</span>
                <KrumWordmark className="text-sm" />
                <span>{t("landing_cta_suffix")}</span>
                <ArrowRight className="size-4 ml-0.5" />
              </Link>
            </div>
          </div>

          {/* Sample Sunlit Ceramic Recap Preview */}
          <div className="w-full max-w-sm mx-auto flex flex-col gap-2.5">
            <ShareRecapCard
              bill={SAMPLE_BILL}
              split={SAMPLE_SPLIT}
              showBrandHeader
            />
            <p
              className="text-center text-xs font-medium"
              style={{ color: "var(--krum-muted)" }}
            >
              {t("landing_preview_caption")}
            </p>
          </div>
        </div>

        {/* Value Props */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-16">
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="krum-card p-5 flex flex-col gap-2.5">
              <span
                className="w-10 h-10 rounded-2xl inline-flex items-center justify-center"
                style={{
                  background: "var(--krum-accent-soft)",
                  color: "var(--krum-accent)",
                }}
              >
                <Icon className="size-5" />
              </span>
              <h2 className="text-sm font-extrabold tracking-tight">{title}</h2>
              <p
                className="text-xs leading-relaxed"
                style={{ color: "var(--krum-muted)" }}
              >
                {desc}
              </p>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer
        className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-2 text-xs"
        style={{
          borderTop: "1px solid var(--krum-border)",
          color: "var(--krum-muted)",
        }}
      >
        <span className="inline-flex items-center">
          <span>&copy; {new Date().getFullYear()}&nbsp;</span>
          <KrumWordmark
            withMark
            markSize={14}
            className="text-xs"
            style={{ color: "var(--krum-ink)" }}
          />
          <span>. All rights reserved.</span>
        </span>
        <span>
          Made by{" "}
          <a
            href="https://www.richielagito.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline"
            style={{ color: "var(--krum-ink)" }}
          >
            Richie
          </a>
        </span>
      </footer>
    </div>
  );
}
