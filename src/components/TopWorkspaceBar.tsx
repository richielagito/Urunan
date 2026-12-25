import {
  Plus,
  Trash2,
  Share2,
  Settings,
  Home,
  Columns2,
  Maximize2,
  ListChecks,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { BillSession, SplitCalculation } from "@/types/bill";
import { formatRupiah } from "@/lib/format";
import KrumLogo from "@/components/KrumLogo";
import LanguageToggle from "@/components/LanguageToggle";

export type LayoutMode = "split" | "canvas" | "manage";

interface TopWorkspaceBarProps {
  bills: BillSession[];
  activeBill: BillSession;
  split: SplitCalculation;
  layoutMode: LayoutMode;
  showSettings: boolean;
  onChangeLayoutMode: (mode: LayoutMode) => void;
  onToggleSettings: () => void;
  onSwitchBill: (id: string) => void;
  onCreateBill: (title?: string) => void;
  onDeleteBill: (id: string) => void;
  onBillNameChange: (name: string) => void;
  onOpenShareDialog: () => void;
}

export default function TopWorkspaceBar({
  bills,
  activeBill,
  split,
  layoutMode,
  showSettings,
  onChangeLayoutMode,
  onToggleSettings,
  onSwitchBill,
  onCreateBill,
  onDeleteBill,
  onBillNameChange,
  onOpenShareDialog,
}: TopWorkspaceBarProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <header className="krum-topbar">
      {/* Left: Brand + Bill Switcher + Title */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <KrumLogo size={26} showWordmark={false} />
        <span
          className="krum-desktop-only font-extrabold tracking-tight text-base leading-none shrink-0"
          style={{ color: "var(--krum-ink)" }}
        >
          krum
        </span>

        <span
          className="krum-desktop-only h-5 w-px shrink-0"
          style={{ background: "var(--krum-border)" }}
          aria-hidden="true"
        />

        <div className="flex items-center gap-1.5 min-w-0">
          <label htmlFor="krum-bill-switcher" className="sr-only">
            {t("bill_aria")}
          </label>
          <select
            id="krum-bill-switcher"
            className="krum-input krum-bill-select py-1 px-2.5 text-xs font-semibold w-auto max-w-[155px] sm:max-w-[175px]"
            value={activeBill.id}
            onChange={(e) => onSwitchBill(e.target.value)}
          >
            {bills.map((bill) => (
              <option key={bill.id} value={bill.id}>
                {bill.billName.trim() || t("new_bill_default")}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onCreateBill(t("new_bill_default"))}
            className="krum-btn-secondary w-7 h-7 sm:w-auto sm:h-7 sm:px-2.5 text-xs inline-flex items-center justify-center gap-1 shrink-0"
            aria-label={t("new_bill")}
            title={t("new_bill")}
          >
            <Plus className="size-3.5" />
            <span className="krum-desktop-only">{t("new_bill")}</span>
          </button>

          {bills.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteBill(activeBill.id)}
              className="krum-desktop-only krum-btn-secondary w-7 h-7 items-center justify-center shrink-0"
              style={{ color: "var(--krum-muted)" }}
              aria-label={t("delete_bill_aria")}
              title={t("delete_bill_aria")}
            >
              <Trash2 className="size-3.5" />
            </button>
          )}

          <input
            type="text"
            value={activeBill.billName}
            onChange={(e) => onBillNameChange(e.target.value)}
            placeholder={t("bill_placeholder")}
            aria-label={t("bill_aria")}
            className="krum-desktop-only krum-inline-input font-bold text-sm min-w-[110px] max-w-[190px] ml-1"
            style={{ color: "var(--krum-ink)" }}
          />
        </div>
      </div>

      {/* Center: Desktop Layout Switcher */}
      <div
        className="krum-desktop-only krum-segmented shrink-0"
        role="group"
        aria-label="Workspace layout"
      >
        <button
          type="button"
          className="krum-segmented-btn"
          aria-pressed={layoutMode === "split"}
          onClick={() => onChangeLayoutMode("split")}
        >
          <Columns2 className="size-3.5" />
          <span>{t("mode_split")}</span>
        </button>
        <button
          type="button"
          className="krum-segmented-btn"
          aria-pressed={layoutMode === "canvas"}
          onClick={() => onChangeLayoutMode("canvas")}
        >
          <Maximize2 className="size-3.5" />
          <span>{t("mode_canvas")}</span>
        </button>
        <button
          type="button"
          className="krum-segmented-btn"
          aria-pressed={layoutMode === "manage"}
          onClick={() => onChangeLayoutMode("manage")}
        >
          <ListChecks className="size-3.5" />
          <span>{t("mode_manage")}</span>
        </button>
      </div>

      {/* Right: Grand Total + Share + Language + Settings + Home (NO Undo) */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="krum-desktop-only flex-col items-end leading-tight mr-1">
          <span
            className="text-[11px] font-semibold"
            style={{
              color: split.isSplitComplete
                ? "var(--krum-success-fg)"
                : "var(--krum-warn-fg)",
            }}
          >
            {split.isSplitComplete
              ? `✓ ${t("split_status_complete")}`
              : t("split_status_partial", { count: split.unassignedItemCount })}
          </span>
          <span className="krum-mono text-sm font-bold tracking-tight">
            {formatRupiah(split.totalReceiptCost)}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenShareDialog}
          className="krum-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1.5 shrink-0"
        >
          <Share2 className="size-3.5" />
          <span className="hidden sm:inline">{t("settle_btn")}</span>
        </button>

        <LanguageToggle />

        <button
          type="button"
          onClick={onToggleSettings}
          aria-pressed={showSettings}
          className="krum-btn-secondary w-8 h-8 inline-flex items-center justify-center shrink-0"
          style={
            showSettings
              ? {
                  borderColor: "var(--krum-accent)",
                  color: "var(--krum-accent)",
                  background: "var(--krum-accent-soft)",
                }
              : undefined
          }
          title={t("settings_tooltip")}
          aria-label={t("settings_tooltip")}
        >
          <Settings className="size-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            window.localStorage.removeItem("krum_has_visited");
            navigate("/");
          }}
          className="krum-desktop-only krum-btn-secondary w-8 h-8 items-center justify-center shrink-0"
          title={t("home_tooltip")}
          aria-label={t("home_tooltip")}
        >
          <Home className="size-3.5" />
        </button>
      </div>
    </header>
  );
}
