import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Undo2, Home, Settings, Receipt, Users, Share2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BillSession, SplitCalculation } from "@/types/bill";
import type { ParsedItem } from "@/lib/gemini";
import { formatRupiah, buildWhatsAppSummary } from "@/lib/format";
import { toJpeg } from "@/lib/html-to-image";
import KrumLogo from "@/components/KrumLogo";
import LanguageToggle from "@/components/LanguageToggle";
import BillHistoryBar from "@/components/BillHistoryBar";
import ItemsTab from "@/components/ItemsTab";
import CrewTab from "@/components/CrewTab";
import RecapTab from "@/components/RecapTab";
import ShareRecapCard from "@/components/ShareRecapCard";
import ShareDialog from "@/components/ShareDialog";

type SidebarTab = "items" | "crew" | "recap";

interface WorkspaceSidebarProps {
  bills: BillSession[];
  activeBill: BillSession;
  split: SplitCalculation;
  selectedItemId: string | null;
  geminiApiKey: string;
  canUndo: boolean;
  shareDialogOpen: boolean;
  onSetShareDialogOpen: (open: boolean) => void;
  onSelectItem: (itemId: string | null) => void;
  onSetGeminiApiKey: (key: string) => void;
  onUndo: () => void;
  onSwitchBill: (id: string) => void;
  onCreateBill: (title?: string) => void;
  onDeleteBill: (id: string) => void;
  onBillNameChange: (name: string) => void;
  onAddItem: (name: string, price: number, quantity: number) => string;
  onUpdateItem: (id: string, name: string, price: number, quantity: number) => void;
  onDeleteItem: (id: string) => void;
  onAddParsedItems: (items: ParsedItem[]) => void;
  onToggleItemAll: (itemId: string) => void;
  onSplitAllItems: () => void;
  onSetTax: (value: number) => void;
  onSetServiceCharge: (value: number) => void;
  onSetDiscount: (value: number) => void;
  onSetOtherFees: (value: number) => void;
  onAddParticipant: (name: string, emoji: string, color: string) => void;
  onUpdateParticipant: (
    id: string,
    name: string,
    emoji: string,
    color: string
  ) => void;
  onDeleteParticipant: (id: string) => void;
  onSetPayerId: (id: string | null) => void;
  onSetPaymentNote: (note: string) => void;
  generateShareUrl: () => string;
  onNotify: (message: string) => void;
}

const TAB_KEYS: SidebarTab[] = ["items", "crew", "recap"];

export default function WorkspaceSidebar({
  bills,
  activeBill,
  split,
  selectedItemId,
  geminiApiKey,
  canUndo,
  shareDialogOpen,
  onSetShareDialogOpen,
  onSelectItem,
  onSetGeminiApiKey,
  onUndo,
  onSwitchBill,
  onCreateBill,
  onDeleteBill,
  onBillNameChange,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onAddParsedItems,
  onToggleItemAll,
  onSplitAllItems,
  onSetTax,
  onSetServiceCharge,
  onSetDiscount,
  onSetOtherFees,
  onAddParticipant,
  onUpdateParticipant,
  onDeleteParticipant,
  onSetPayerId,
  onSetPaymentNote,
  generateShareUrl,
  onNotify,
}: WorkspaceSidebarProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<SidebarTab>("items");
  const [showSettings, setShowSettings] = useState(false);
  const [isSharingImage, setIsSharingImage] = useState(false);

  const captureRef = useRef<HTMLDivElement>(null);
  const itemsPanelRef = useRef<HTMLDivElement>(null);
  const crewPanelRef = useRef<HTMLDivElement>(null);
  const recapPanelRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<SidebarTab, HTMLButtonElement | null>>({
    items: null,
    crew: null,
    recap: null,
  });

  // Sync hidden="until-found" find-in-page beforematch events
  useEffect(() => {
    const panels: Array<{ key: SidebarTab; el: HTMLDivElement | null }> = [
      { key: "items", el: itemsPanelRef.current },
      { key: "crew", el: crewPanelRef.current },
      { key: "recap", el: recapPanelRef.current },
    ];

    const cleanups: Array<() => void> = [];
    for (const { key, el } of panels) {
      if (!el) continue;
      if (activeTab !== key) {
        el.setAttribute("hidden", "until-found");
      } else {
        el.removeAttribute("hidden");
      }
      const onMatch = () => setActiveTab(key);
      el.addEventListener("beforematch", onMatch);
      cleanups.push(() => el.removeEventListener("beforematch", onMatch));
    }
    return () => {
      for (const fn of cleanups) fn();
    };
  }, [activeTab]);

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = TAB_KEYS[(idx + 1) % TAB_KEYS.length];
      setActiveTab(next);
      tabRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const next = TAB_KEYS[(idx - 1 + TAB_KEYS.length) % TAB_KEYS.length];
      setActiveTab(next);
      tabRefs.current[next]?.focus();
    }
  };

  const copyText = useCallback(
    (text: string, toastMessage: string) => {
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(text).catch(() => {});
      }
      onNotify(toastMessage);
    },
    [onNotify]
  );

  const handleCopyWhatsApp = useCallback(() => {
    const text = buildWhatsAppSummary(activeBill, split, {
      total: t("total_bill"),
      transferTo: t("transfer_to"),
      badgeLabel: (key) => t(`badge_${key}`),
    });
    copyText(text, t("copied_wa"));
  }, [activeBill, split, t, copyText]);

  const handleCopyLink = useCallback(() => {
    copyText(generateShareUrl(), t("copied_link"));
  }, [generateShareUrl, copyText, t]);

  const handleCopyPayment = useCallback(
    (text: string) => {
      copyText(text, t("copied_payment"));
    },
    [copyText, t]
  );

  const handleShareImage = useCallback(async () => {
    if (!captureRef.current) return;
    setIsSharingImage(true);

    const slug = activeBill.billName
      ? activeBill.billName.toLowerCase().replace(/[^a-z0-9]+/g, "-")
      : "krum";
    const filename = `${slug}-recap.jpg`;

    try {
      const dataUrl = await toJpeg(captureRef.current, {
        quality: 0.95,
        backgroundColor: "#F5F4F0",
        cacheBust: true,
        pixelRatio: 2,
      });

      const response = await fetch(dataUrl);
      if (!response.ok) {
        throw new Error(`Failed to read image data (${response.status})`);
      }
      const blob = await response.blob();
      const file = new File([blob], filename, { type: "image/jpeg" });

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: activeBill.billName ? `Krum — ${activeBill.billName}` : "Krum Split",
        });
      } else {
        const link = document.createElement("a");
        link.download = filename;
        link.href = dataUrl;
        link.click();
      }
    } catch {
      onNotify(t("qr_error"));
    } finally {
      setIsSharingImage(false);
    }
  }, [activeBill.billName, onNotify, t]);

  const shareUrl = shareDialogOpen ? generateShareUrl() : "";

  return (
    <aside className="krum-sidebar krum-card" aria-label="Bill controls">
      {/* Header */}
      <div className="px-4 pt-3.5 pb-3 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <KrumLogo size={28} />
          <div className="flex items-center gap-1.5">
            <LanguageToggle />
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="krum-btn-secondary w-8 h-8 inline-flex items-center justify-center"
              title={t("undo")}
              aria-label={t("undo")}
            >
              <Undo2 className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                window.localStorage.removeItem("krum_has_visited");
                navigate("/");
              }}
              className="krum-btn-secondary w-8 h-8 inline-flex items-center justify-center"
              title={t("home_tooltip")}
              aria-label={t("home_tooltip")}
            >
              <Home className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowSettings((prev) => !prev)}
              aria-pressed={showSettings}
              className="krum-btn-secondary w-8 h-8 inline-flex items-center justify-center"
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
          </div>
        </div>

        {/* Collapsible API Key Panel */}
        {showSettings && (
          <div
            className="p-3 flex flex-col gap-2"
            style={{
              background: "var(--krum-surface-subtle)",
              border: "1px solid var(--krum-border)",
              borderRadius: "var(--krum-radius-md)",
            }}
          >
            <h3 className="text-xs font-bold">{t("settings_title")}</h3>
            <p className="text-xs leading-relaxed" style={{ color: "var(--krum-muted)" }}>
              {t("settings_desc")}
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                value={geminiApiKey}
                onChange={(e) => onSetGeminiApiKey(e.target.value)}
                placeholder={t("settings_placeholder")}
                aria-label={t("settings_placeholder")}
                className="krum-input krum-mono py-1.5 text-xs flex-1 min-w-0"
              />
              {geminiApiKey && (
                <button
                  type="button"
                  onClick={() => onSetGeminiApiKey("")}
                  className="krum-btn-secondary px-3 py-1.5 text-xs shrink-0"
                  style={{ color: "var(--krum-danger-fg)" }}
                >
                  {t("settings_clear")}
                </button>
              )}
            </div>
          </div>
        )}

        <BillHistoryBar
          bills={bills}
          activeBill={activeBill}
          onSwitchBill={onSwitchBill}
          onCreateBill={onCreateBill}
          onDeleteBill={onDeleteBill}
          onBillNameChange={onBillNameChange}
        />

        {/* Accessible Tabs */}
        <div className="krum-tablist" role="tablist" aria-label="Bill sections">
          <button
            ref={(el) => {
              tabRefs.current.items = el;
            }}
            type="button"
            role="tab"
            id="krum-tab-items"
            aria-selected={activeTab === "items"}
            tabIndex={activeTab === "items" ? 0 : -1}
            onClick={() => setActiveTab("items")}
            onKeyDown={(e) => handleTabKeyDown(e, 0)}
            className="krum-tab"
          >
            <Receipt className="size-3.5" />
            <span>
              {t("tab_items")} ({activeBill.items.length})
            </span>
          </button>

          <button
            ref={(el) => {
              tabRefs.current.crew = el;
            }}
            type="button"
            role="tab"
            id="krum-tab-crew"
            aria-selected={activeTab === "crew"}
            tabIndex={activeTab === "crew" ? 0 : -1}
            onClick={() => setActiveTab("crew")}
            onKeyDown={(e) => handleTabKeyDown(e, 1)}
            className="krum-tab"
          >
            <Users className="size-3.5" />
            <span>
              {t("tab_crew")} ({activeBill.participants.length})
            </span>
          </button>

          <button
            ref={(el) => {
              tabRefs.current.recap = el;
            }}
            type="button"
            role="tab"
            id="krum-tab-recap"
            aria-selected={activeTab === "recap"}
            tabIndex={activeTab === "recap" ? 0 : -1}
            onClick={() => setActiveTab("recap")}
            onKeyDown={(e) => handleTabKeyDown(e, 2)}
            className="krum-tab"
          >
            <Share2 className="size-3.5" />
            <span>{t("tab_recap")}</span>
          </button>
        </div>
      </div>

      {/* Tab Panels */}
      <div className="flex-1 overflow-y-auto krum-scroll min-h-0">
        <div
          ref={itemsPanelRef}
          role="tabpanel"
          aria-labelledby="krum-tab-items"
          tabIndex={activeTab === "items" ? 0 : undefined}
        >
          <ItemsTab
            bill={activeBill}
            selectedItemId={selectedItemId}
            geminiApiKey={geminiApiKey}
            onSelectItem={onSelectItem}
            onRequireSettings={() => setShowSettings(true)}
            onAddItem={onAddItem}
            onUpdateItem={onUpdateItem}
            onDeleteItem={onDeleteItem}
            onAddParsedItems={onAddParsedItems}
            onToggleItemAll={onToggleItemAll}
            onSplitAllItems={onSplitAllItems}
            onSetTax={onSetTax}
            onSetServiceCharge={onSetServiceCharge}
            onSetDiscount={onSetDiscount}
            onSetOtherFees={onSetOtherFees}
            onSetBillName={onBillNameChange}
            onNotify={onNotify}
          />
        </div>

        <div
          ref={crewPanelRef}
          role="tabpanel"
          aria-labelledby="krum-tab-crew"
          tabIndex={activeTab === "crew" ? 0 : undefined}
        >
          <CrewTab
            bill={activeBill}
            split={split}
            onAddParticipant={onAddParticipant}
            onUpdateParticipant={onUpdateParticipant}
            onDeleteParticipant={onDeleteParticipant}
            onSetPayerId={onSetPayerId}
            onSetPaymentNote={onSetPaymentNote}
          />
        </div>

        <div
          ref={recapPanelRef}
          role="tabpanel"
          aria-labelledby="krum-tab-recap"
          tabIndex={activeTab === "recap" ? 0 : undefined}
        >
          <RecapTab
            bill={activeBill}
            split={split}
            isSharingImage={isSharingImage}
            onShareImage={handleShareImage}
            onCopyWhatsApp={handleCopyWhatsApp}
            onCopyLink={handleCopyLink}
            onOpenQrDialog={() => onSetShareDialogOpen(true)}
            onCopyPayment={handleCopyPayment}
          />
        </div>
      </div>

      {/* Sticky Footer */}
      <div
        className="px-4 py-3 flex items-center justify-between gap-2"
        style={{
          borderTop: "1px solid var(--krum-border)",
          background: "var(--krum-surface-subtle)",
        }}
      >
        <div className="flex flex-col min-w-0">
          <span
            className="text-xs font-semibold truncate"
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
          <span className="krum-mono text-base font-bold tracking-tight">
            {formatRupiah(split.totalReceiptCost)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSetShareDialogOpen(true)}
          className="krum-btn-primary px-4 py-2 text-xs shrink-0 inline-flex items-center gap-1.5"
        >
          <Share2 className="size-3.5" />
          <span>{t("settle_btn")}</span>
        </button>
      </div>

      <ShareDialog
        open={shareDialogOpen}
        shareUrl={shareUrl}
        isSharingImage={isSharingImage}
        onClose={() => onSetShareDialogOpen(false)}
        onCopyLink={handleCopyLink}
        onCopyWhatsApp={handleCopyWhatsApp}
        onShareImage={handleShareImage}
      />

      {/* Offscreen capture frame for high-DPI JPEG export */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: -9999,
          left: -9999,
          pointerEvents: "none",
        }}
      >
        <div ref={captureRef} className="krum-capture-frame">
          <ShareRecapCard
            bill={activeBill}
            split={split}
            showBrandHeader
            defaultExpanded
            showWatermark
          />
        </div>
      </div>
    </aside>
  );
}
