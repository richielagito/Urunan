import { useTranslation } from "react-i18next";
import { setAppLanguage, type AppLanguage } from "@/lib/i18n";

export default function LanguageToggle() {
  const { i18n } = useTranslation();
  const current: AppLanguage = i18n.language === "en" ? "en" : "id";

  return (
    <div className="krum-lang-group" role="group" aria-label="Language">
      <button
        type="button"
        className="krum-lang-btn"
        aria-pressed={current === "id"}
        onClick={() => setAppLanguage("id")}
      >
        ID
      </button>
      <button
        type="button"
        className="krum-lang-btn"
        aria-pressed={current === "en"}
        onClick={() => setAppLanguage("en")}
      >
        EN
      </button>
    </div>
  );
}
