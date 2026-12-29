import { useRef } from "react";
import {
  Plus,
  Trash2,
  Share2,
  Settings,
  Home,
  Columns2,
  Maximize2,
  ListChecks,
  X,
  ChevronDown,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { BillSession, SplitCalculation } from "@/types/bill";
import { formatRupiah } from "@/lib/format";
import KrumLogo, { KrumWordmark } from "@/components/KrumLogo";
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
  const billInputRef = useRef<HTMLInputElement>(null);
  const canShare = activeBill.items.length > 0 && activeBill.participants.length > 0;

  return (
    <header className="krum-topbar">
      {/* Left: Brand + Editable Place Name + Compact Switcher */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <KrumLogo size={26} showWordmark={false} />
        <KrumWordmark
          className="krum-desktop-only text-base shrink-0"
          style={{ color: "var(--krum-ink)" }}
        />

        <span
          className="krum-desktop-only h-5 w-px shrink-0"
          style={{ background: "var(--krum-border)" }}
          aria-hidden="true"
        />

        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <div className="relative flex items-center flex-1 min-w-0 max-w-[240px] sm:max-w-[260px]">
            <input
              ref={billInputRef}
              type="text"
              value={activeBill.billName}
              onChange={(e) => onBillNameChange(e.target.value)}
              placeholder={t("bill_placeholder_short")}
              aria-label={t("bill_aria")}
              className="krum-bill-name-input"
            />
            {activeBill.billName.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onBillNameChange("");
                  billInputRef.current?.focus();
                }}
                aria-label={t("clear_bill_name_aria")}
                title={t("clear_bill_name_aria")}
                className="absolute right-1.5 w-5 h-5 rounded-full bg-transparent border-0 p-0 inline-flex items-center justify-center cursor-pointer hover:bg-black/10"
                style={{ color: "var(--krum-muted)" }}
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          {bills.length > 1 && (
            <div className="relative w-7 h-7 shrink-0">
              <span
                className="krum-btn-secondary w-7 h-7 inline-flex items-center justify-center pointer-events-none"
                aria-hidden="true"
              >
                <ChevronDown className="size-3.5" />
              </span>
              <select
                id="krum-bill-switcher"
                aria-label={t("switch_bill_aria")}
                value={activeBill.id}
                onChange={(e) => onSwitchBill(e.target.value)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              >
                {bills.map((bill) => (
                  <option key={bill.id} value={bill.id}>
                    {bill.billName.trim() || t("new_bill_default")}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={() => onCreateBill("")}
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
              className="hidden sm:inline-flex krum-btn-secondary w-7 h-7 items-center justify-center shrink-0"
              style={{ color: "var(--krum-muted)" }}
              aria-label={t("delete_bill_aria")}
              title={t("delete_bill_aria")}
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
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
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="krum-desktop-only flex-col items-end leading-tight mr-1">
          <span
            className="text-[11px] font-semibold"
            style={{
              color:
                activeBill.items.length === 0
                  ? "var(--krum-muted)"
                  : activeBill.participants.length === 0
                    ? "var(--krum-warn-fg)"
                    : split.isSplitComplete
                      ? "var(--krum-success-fg)"
                      : "var(--krum-warn-fg)",
            }}
          >
            {activeBill.items.length === 0
              ? t("bill_status_empty")
              : activeBill.participants.length === 0
                ? t("bill_status_need_crew")
                : split.isSplitComplete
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
          disabled={!canShare}
          title={!canShare ? t("settle_disabled_tooltip") : t("settle_btn")}
          aria-label={t("settle_btn")}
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
