import { Check, KeyRound, Link2, UserX } from "lucide-react";
import { useTranslation } from "react-i18next";

const SHOWCASE_BADGES = [
  { icon: "👑", labelKey: "badge_sultan", cls: "krum-badge-sultan" },
  { icon: "🎂", labelKey: "badge_ultah", cls: "krum-badge-rose" },
  { icon: "☕", labelKey: "badge_kafein", cls: "krum-badge-amber" },
  { icon: "🪙", labelKey: "badge_hemat", cls: "krum-badge-hemat" },
  { icon: "🧋", labelKey: "badge_boba", cls: "krum-badge-beban" },
  { icon: "🚗", labelKey: "badge_sopir", cls: "krum-badge-sky" },
  { icon: "📸", labelKey: "badge_fotografer", cls: "krum-badge-sky" },
  { icon: "🌟", labelKey: "badge_mainchar", cls: "krum-badge-amber" },
];

function DecorativeQrMini() {
  return (
    <svg
      width="72"
      height="72"
      viewBox="0 0 21 21"
      className="shrink-0 block rounded-lg"
      aria-hidden="true"
    >
      <rect width="21" height="21" rx="2" fill="#FFFFFF" />
      <path
        d="M2 2h6v6H2V2zm1 1v4h4V3H3zm1 1h2v2H4V4zm9-2h6v6h-6V2zm1 1v4h4V3h-4zm1 1h2v2h-2V4zM2 13h6v6H2v-6zm1 1v4h4v-4H3zm1 1h2v2H4v-2z"
        fill="#1A1A1A"
      />
      <path
        d="M10 3h1v2h-1V3zm0 4h1v1h-1V7zm-1 3h2v1H9v-1zm3 0h2v2h-2v-2zm4 0h3v1h-3v-1zm-6 3h1v3h-1v-3zm3 0h1v1h-1v-1zm2 0h2v2h-2v-2zm3 0h1v3h-1v-3zm-5 3h2v2h-2v-2zm3 2h1v1h-1v-1zm2-1h1v2h-1v-2zM3 10h2v1H3v-1zm3 0h2v2H6v-2z"
        fill="#1A1A1A"
      />
    </svg>
  );
}

export default function CraftShowcaseSection() {
  const { t } = useTranslation();

  const privacyPillars = [
    {
      icon: UserX,
      title: t("privacy_1_title"),
      desc: t("privacy_1_desc"),
    },
    {
      icon: Link2,
      title: t("privacy_2_title"),
      desc: t("privacy_2_desc"),
    },
    {
      icon: KeyRound,
      title: t("privacy_3_title"),
      desc: t("privacy_3_desc"),
    },
  ];

  return (
    <section
      id="fitur"
      aria-label={t("nav_features")}
      className="w-full max-w-6xl mx-auto px-5 sm:px-8 pb-16 sm:pb-24 flex flex-col gap-5"
    >
      {/* Asymmetric Craft Row */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.12fr_0.88fr] gap-5">
        <article className="krum-card krum-reveal p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-2.5 max-w-lg">
            <p
              className="krum-mono text-xs font-bold tracking-[0.14em]"
              style={{ color: "var(--krum-accent)" }}
            >
              {t("craft_math_eyebrow")}
            </p>
            <h2
              className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug"
              style={{ color: "var(--krum-ink)" }}
            >
              {t("craft_math_title")}
            </h2>
            <p
              className="text-sm leading-relaxed"
              style={{ color: "var(--krum-muted)" }}
            >
              {t("craft_math_desc")}
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              {SHOWCASE_BADGES.map((badge) => (
                <span key={badge.labelKey} className={`krum-badge py-1 px-3 ${badge.cls}`}>
                  <span aria-hidden="true">{badge.icon}</span>
                  <span>{t(badge.labelKey)}</span>
                </span>
              ))}
            </div>

            <div
              className="pt-3.5 text-xs font-semibold krum-mono"
              style={{
                borderTop: "1px dashed var(--krum-border)",
                color: "var(--krum-success-fg)",
              }}
            >
              ✓ {t("craft_math_zero_diff")}
            </div>
          </div>
        </article>

        <article className="krum-card krum-reveal p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-2.5">
            <p
              className="krum-mono text-xs font-bold tracking-[0.14em]"
              style={{ color: "var(--krum-accent)" }}
            >
              {t("craft_share_eyebrow")}
            </p>
            <h2
              className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug"
              style={{ color: "var(--krum-ink)" }}
            >
              {t("craft_share_title")}
            </h2>
            <p
              className="text-sm leading-relaxed"
              style={{ color: "var(--krum-muted)" }}
            >
              {t("craft_share_desc")}
            </p>
          </div>

          <div className="krum-mini-stage p-4 flex items-center gap-4">
            <div
              className="p-1.5 rounded-xl shrink-0"
              style={{
                background: "#FFFFFF",
                border: "1px solid var(--krum-border)",
              }}
            >
              <DecorativeQrMini />
            </div>

            <div className="min-w-0 flex flex-col gap-2">
              <div
                className="krum-mono text-[11px] font-semibold px-2.5 py-1.5 rounded-lg truncate"
                style={{
                  background: "var(--krum-surface)",
                  border: "1px solid var(--krum-border)",
                  color: "var(--krum-ink)",
                }}
              >
                trykrum.vercel.app/#S8B9X…
              </div>
              <span
                className="inline-flex items-center gap-1 text-[11px] font-bold"
                style={{ color: "var(--krum-success-fg)" }}
              >
                <Check className="size-3.5" />
                <span>{t("craft_share_hint")}</span>
              </span>
            </div>
          </div>
        </article>
      </div>

      {/* Warm Charcoal Local-First Privacy Manifesto */}
      <div
        id="privasi"
        className="krum-landing-dark krum-reveal p-7 sm:p-10 mt-2"
      >
        <div className="max-w-2xl">
          <p
            className="krum-mono text-xs font-bold tracking-[0.14em] mb-3"
            style={{ color: "#FF856B" }}
          >
            {t("privacy_eyebrow")}
          </p>
          <h2 className="krum-landing-h2 font-extrabold" style={{ color: "#F5F4F0" }}>
            {t("privacy_title_prefix")}
            <span className="krum-serif italic font-normal" style={{ color: "#FF856B" }}>
              {t("privacy_title_serif")}
            </span>
          </h2>
        </div>

        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 pt-7 mt-7"
          style={{ borderTop: "1px solid rgba(245, 244, 240, 0.14)" }}
        >
          {privacyPillars.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex flex-col gap-2">
              <Icon className="size-5" style={{ color: "#FF856B" }} aria-hidden="true" />
              <h3 className="text-sm font-extrabold" style={{ color: "#F5F4F0" }}>
                {title}
              </h3>
              <p className="text-xs sm:text-[13px] leading-relaxed" style={{ color: "#B7B4AC" }}>
                {desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
