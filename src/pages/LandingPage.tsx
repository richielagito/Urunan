import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import KrumLogo, { KrumWordmark } from "@/components/KrumLogo";
import LanguageToggle from "@/components/LanguageToggle";
import InteractiveHeroDemo from "@/components/landing/InteractiveHeroDemo";
import BankLogoRibbon from "@/components/landing/BankLogoRibbon";
import WorkflowSection from "@/components/landing/WorkflowSection";
import CraftShowcaseSection from "@/components/landing/CraftShowcaseSection";

export default function LandingPage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-dvh krum-canvas-bg flex flex-col">
      <a href="#landing-main" className="krum-skip-link visually-hidden">
        {t("skip_to_content")}
      </a>

      {/* Sticky Ceramic Header */}
      <header className="krum-landing-header w-full">
        <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="no-underline inline-flex items-center"
            aria-label="krum"
          >
            <KrumLogo size={30} />
          </Link>

          <nav
            aria-label="Landing"
            className="hidden md:flex items-center gap-6 text-xs font-semibold"
            style={{ color: "var(--krum-muted)" }}
          >
            <a
              href="#cara-kerja"
              className="no-underline hover:underline"
              style={{ color: "inherit" }}
            >
              {t("nav_how")}
            </a>
            <a
              href="#fitur"
              className="no-underline hover:underline"
              style={{ color: "inherit" }}
            >
              {t("nav_features")}
            </a>
            <a
              href="#privasi"
              className="no-underline hover:underline"
              style={{ color: "inherit" }}
            >
              {t("nav_privacy")}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <LanguageToggle />
            <Link
              to="/app"
              className="krum-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 no-underline whitespace-nowrap"
            >
              <span>{t("landing_open_app")}</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main id="landing-main" className="flex-1">
        {/* Editorial Hero + Live Interactive Playground */}
        <section className="w-full max-w-6xl mx-auto px-5 sm:px-8 pt-12 sm:pt-20 pb-6 flex flex-col items-center text-center">
          <h1
            className="krum-landing-h1 font-extrabold max-w-4xl text-balance"
            style={{ color: "var(--krum-ink)" }}
          >
            <span className="block">{t("landing_title_prefix")}</span>{" "}
            <span className="krum-serif italic font-normal block mt-0.5">
              {t("landing_title_serif")}
            </span>
          </h1>

          <p
            className="text-sm sm:text-base leading-relaxed max-w-xl mt-5"
            style={{ color: "var(--krum-muted)" }}
          >
            {t("landing_desc")}
          </p>

          <div className="flex flex-col items-center gap-3 mt-7">
            <Link
              to="/app"
              className="krum-btn-primary px-7 py-3.5 text-sm inline-flex items-center gap-1.5 no-underline"
            >
              <span>{t("landing_cta_prefix")}</span>
              <KrumWordmark className="text-sm" />
              <span>{t("landing_cta_suffix")}</span>
              <ArrowRight className="size-4 ml-0.5" />
            </Link>
            <p
              className="text-xs font-medium"
              style={{ color: "var(--krum-muted)" }}
            >
              {t("landing_trust_line")}
            </p>
          </div>

          <InteractiveHeroDemo />
        </section>

        <BankLogoRibbon />
        <WorkflowSection />
        <CraftShowcaseSection />

        {/* Editorial Colophon & Closing CTA */}
        <section className="w-full max-w-4xl mx-auto px-5 sm:px-8 py-14 sm:py-20 text-center">
          <div
            className="pt-14 flex flex-col items-center gap-5 krum-reveal"
            style={{ borderTop: "1px solid var(--krum-border)" }}
          >
            <p
              className="krum-serif italic text-base sm:text-lg flex flex-wrap items-center justify-center gap-2 max-w-xl"
              style={{ color: "var(--krum-muted)" }}
            >
              <strong
                className="not-italic font-sans text-xs font-bold inline-flex items-center"
                style={{ color: "var(--krum-ink)" }}
              >
                <span>/</span>
                <KrumWordmark
                  className="not-italic text-xs"
                  style={{ color: "var(--krum-ink)" }}
                />
                <span>/</span>
              </strong>
              <span>({t("dict_pos")})</span>
              <span>— {t("dict_meaning")}</span>
            </p>

            <h2
              className="krum-landing-h2 font-extrabold"
              style={{ color: "var(--krum-ink)" }}
            >
              {t("closing_title_prefix")}{" "}
              <span className="krum-serif italic font-normal inline-flex items-center gap-1.5 flex-wrap justify-center">
                <span>{t("closing_title_serif_prefix")}</span>
                <KrumWordmark
                  withMark
                  markSize={22}
                  className="not-italic font-sans text-[0.72em]"
                  style={{ color: "var(--krum-ink)" }}
                />
                <span>{t("closing_title_serif_suffix")}</span>
              </span>
            </h2>

            <Link
              to="/app"
              className="krum-btn-primary px-7 py-3.5 text-sm inline-flex items-center gap-1.5 no-underline mt-2"
            >
              <span>{t("landing_cta_prefix")}</span>
              <KrumWordmark className="text-sm" />
              <span>{t("landing_cta_suffix")}</span>
              <ArrowRight className="size-4 ml-0.5" />
            </Link>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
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
