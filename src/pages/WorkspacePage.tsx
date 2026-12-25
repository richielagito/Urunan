import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Receipt, Users, Share2, ArrowRight, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useKrumStore } from "@/hooks/useKrumStore";
import KrumLogo, { KrumWordmark } from "@/components/KrumLogo";
import LanguageToggle from "@/components/LanguageToggle";
import TopWorkspaceBar, { type LayoutMode } from "@/components/TopWorkspaceBar";
import WorkspaceSidebar, { type SidebarTab } from "@/components/WorkspaceSidebar";
import PhysicsCanvas from "@/components/PhysicsCanvas";
import ShareRecapCard from "@/components/ShareRecapCard";

type MobileView = "canvas" | SidebarTab;

export default function WorkspacePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const store = useKrumStore();

  const [layoutMode, setLayoutMode] = useState<LayoutMode>("split");
  const [activeTab, setActiveTab] = useState<SidebarTab>("items");
  const [mobileView, setMobileView] = useState<MobileView>("canvas");
  const [showSettings, setShowSettings] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (store.isReadOnly) return;
    try {
      window.localStorage.setItem("krum_has_visited", "true");
    } catch {
      // Ignore storage errors
    }
  }, [store.isReadOnly]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const handleMobileNav = (view: MobileView) => {
    setMobileView(view);
    if (view !== "canvas") {
      setActiveTab(view);
    }
  };

  const handleChangeTab = useCallback((tab: SidebarTab) => {
    setActiveTab(tab);
    setMobileView((prev) => (prev === "canvas" ? prev : tab));
  }, []);

  // Keep selectedItemId valid if item is deleted or bill switches
  const validSelectedItemId = store.activeBill.items.some(
    (item) => item.id === selectedItemId
  )
    ? selectedItemId
    : null;

  if (!store.isInitialized) {
    return (
      <div className="min-h-dvh krum-canvas-bg flex flex-col items-center justify-center gap-3">
        <KrumLogo size={40} />
        <p className="text-xs font-medium" style={{ color: "var(--krum-muted)" }}>
          {t("loading_label")}
        </p>
      </div>
    );
  }

  // Friend-facing read-only shared view
  if (store.isReadOnly) {
    return (
      <main className="min-h-dvh krum-canvas-bg px-4 py-10 sm:py-14">
        {toast && (
          <div className="krum-toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}

        <div className="max-w-md mx-auto flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <KrumLogo size={28} />
            <LanguageToggle />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="krum-badge krum-badge-balance">
              {t("readonly_badge")}
            </span>
          </div>

          <ShareRecapCard
            bill={store.activeBill}
            split={store.split}
            expandable
            showWatermark
            onCopyPayment={(text) => {
              if (navigator.clipboard?.writeText) {
                void navigator.clipboard.writeText(text).catch(() => {});
              }
              notify(t("copied_payment"));
            }}
          />

          <p
            className="text-center text-xs"
            style={{ color: "var(--krum-muted)" }}
          >
            {t("expand_hint")}
          </p>

          {/* Viral Marketing Promo Card */}
          <div
            className="krum-card p-5 text-center flex flex-col items-center gap-3"
            style={{ borderRadius: 24 }}
          >
            <span className="krum-badge krum-badge-sultan">
              {t("readonly_promo_badge")}
            </span>

            <KrumLogo size={26} />

            <h2
              className="text-base font-extrabold tracking-tight leading-snug"
              style={{ color: "var(--krum-ink)" }}
            >
              {t("readonly_promo_title")}
            </h2>

            <p
              className="text-xs leading-relaxed max-w-sm"
              style={{ color: "var(--krum-muted)" }}
            >
              <span>{t("readonly_promo_desc_prefix")} </span>
              <KrumWordmark
                className="text-xs"
                style={{ color: "var(--krum-ink)" }}
              />
              <span> {t("readonly_promo_desc_suffix")}</span>
            </p>

            <button
              type="button"
              onClick={() => store.createNewBill(t("new_bill_default"))}
              className="krum-btn-primary w-full py-2.5 px-5 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <span>{t("readonly_promo_cta_prefix")}</span>
              <KrumWordmark className="text-xs" />
              <span>{t("readonly_promo_cta_suffix")}</span>
              <ArrowRight className="size-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                try {
                  window.localStorage.removeItem("krum_has_visited");
                } catch {
                  // Ignore storage errors
                }
                navigate("/");
              }}
              className="bg-transparent border-0 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
              style={{ color: "var(--krum-muted)" }}
            >
              <span>{t("readonly_promo_learn_prefix")}</span>
              <KrumWordmark
                className="text-xs"
                style={{ color: "var(--krum-ink)" }}
              />
              {t("readonly_promo_learn_suffix") && (
                <span>{t("readonly_promo_learn_suffix")}</span>
              )}
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="krum-shell krum-canvas-bg">
      {toast && (
        <div className="krum-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <TopWorkspaceBar
        bills={store.bills}
        activeBill={store.activeBill}
        split={store.split}
        layoutMode={layoutMode}
        showSettings={showSettings}
        onChangeLayoutMode={setLayoutMode}
        onToggleSettings={() => setShowSettings((prev) => !prev)}
        onSwitchBill={(id) => {
          setSelectedItemId(null);
          store.switchBill(id);
        }}
        onCreateBill={(title) => {
          setSelectedItemId(null);
          store.createNewBill(title);
        }}
        onDeleteBill={(id) => {
          setSelectedItemId(null);
          store.deleteBill(id);
        }}
        onBillNameChange={store.setBillName}
        onOpenShareDialog={() => setShareDialogOpen(true)}
      />

      {/* Collapsible API Key Settings Panel (accessible across all layout modes) */}
      {showSettings && (
        <div
          className="px-4 py-3 shrink-0"
          style={{
            background: "var(--krum-surface)",
            borderBottom: "1px solid var(--krum-border)",
          }}
        >
          <div className="max-w-3xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-xs font-bold">{t("settings_title")}</h3>
              <p
                className="text-xs leading-relaxed mt-0.5"
                style={{ color: "var(--krum-muted)" }}
              >
                {t("settings_desc")}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 sm:w-[320px]">
              <input
                type="password"
                value={store.geminiApiKey}
                onChange={(e) => store.setGeminiApiKey(e.target.value)}
                placeholder={t("settings_placeholder")}
                aria-label={t("settings_placeholder")}
                className="krum-input krum-mono py-1.5 text-xs flex-1 min-w-0"
              />
              {store.geminiApiKey && (
                <button
                  type="button"
                  onClick={() => store.setGeminiApiKey("")}
                  className="krum-btn-secondary px-2.5 py-1.5 text-xs shrink-0"
                  style={{ color: "var(--krum-danger-fg)" }}
                >
                  {t("settings_clear")}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="krum-btn-secondary w-8 h-8 inline-flex items-center justify-center shrink-0"
                aria-label={t("share_dialog_close")}
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main
        className="krum-workspace-body"
        data-layout={layoutMode}
        data-mobile-view={mobileView}
      >
        <WorkspaceSidebar
          activeBill={store.activeBill}
          split={store.split}
          friendPresets={store.friendPresets}
          activeTab={activeTab}
          isExpandedLayout={layoutMode === "manage"}
          canDeleteBill={store.bills.length > 1}
          selectedItemId={validSelectedItemId}
          geminiApiKey={store.geminiApiKey}
          shareDialogOpen={shareDialogOpen}
          onChangeTab={handleChangeTab}
          onSetShareDialogOpen={setShareDialogOpen}
          onRequireSettings={() => setShowSettings(true)}
          onSelectItem={setSelectedItemId}
          onBillNameChange={store.setBillName}
          onDeleteActiveBill={() => {
            setSelectedItemId(null);
            store.deleteBill(store.activeBill.id);
          }}
          onAddItem={store.addItem}
          onUpdateItem={store.updateItem}
          onDeleteItem={store.deleteItem}
          onAddParsedItems={store.addParsedItems}
          onToggleItemAll={store.splitItemWithAll}
          onSplitAllItems={store.splitAllItemsEqually}
          onSplitUnassignedItems={store.splitUnassignedItemsEqually}
          onSetTax={store.setTax}
          onSetServiceCharge={store.setServiceCharge}
          onSetDiscount={store.setDiscount}
          onSetOtherFees={store.setOtherFees}
          onAddParticipant={store.addParticipant}
          onUpdateParticipant={store.updateParticipant}
          onDeleteParticipant={store.deleteParticipant}
          onSavePreset={(name) => {
            const saved = store.saveCurrentCrewAsPreset(name);
            if (saved) notify(t("presets_saved_toast", { name: saved.name }));
          }}
          onApplyPreset={(presetId) => {
            const result = store.applyFriendPreset(presetId);
            if (!result) return;
            if (result.mode === "replaced") {
              notify(
                t("presets_applied_replace_toast", {
                  name: result.presetName,
                  count: result.count,
                })
              );
            } else if (result.count > 0) {
              notify(
                t("presets_applied_merge_toast", {
                  name: result.presetName,
                  count: result.count,
                })
              );
            } else {
              notify(
                t("presets_already_present_toast", { name: result.presetName })
              );
            }
          }}
          onDeletePreset={store.deleteFriendPreset}
          onSetPayerId={store.setPayerId}
          onSetPaymentNote={store.setPaymentNote}
          onToggleParticipantSettled={store.toggleParticipantSettled}
          generateShareUrl={store.generateShareUrl}
          onNotify={notify}
        />

        <PhysicsCanvas
          bill={store.activeBill}
          split={store.split}
          selectedItemId={validSelectedItemId}
          onSelectItem={setSelectedItemId}
          onToggleTether={store.toggleTether}
          onAddTether={store.addTether}
          onClearItemTethers={store.clearItemTethers}
          onSplitItemWithAll={store.splitItemWithAll}
          onSplitUnassignedItems={store.splitUnassignedItemsEqually}
          onClearActiveBill={store.clearActiveBill}
        />
      </main>

      {/* Mobile 4-Tab Bottom Navigation Bar */}
      <nav className="krum-mobile-bottom-nav" aria-label="Workspace view">
        <button
          type="button"
          className="krum-mobile-nav-item"
          aria-pressed={mobileView === "canvas"}
          onClick={() => handleMobileNav("canvas")}
        >
          <Sparkles className="size-4" />
          <span>{t("mob_canvas")}</span>
        </button>
        <button
          type="button"
          className="krum-mobile-nav-item"
          aria-pressed={mobileView === "items"}
          onClick={() => handleMobileNav("items")}
        >
          <Receipt className="size-4" />
          <span>
            {t("tab_items")} ({store.activeBill.items.length})
          </span>
        </button>
        <button
          type="button"
          className="krum-mobile-nav-item"
          aria-pressed={mobileView === "crew"}
          onClick={() => handleMobileNav("crew")}
        >
          <Users className="size-4" />
          <span>
            {t("tab_crew")} ({store.activeBill.participants.length})
          </span>
        </button>
        <button
          type="button"
          className="krum-mobile-nav-item"
          aria-pressed={mobileView === "recap"}
          onClick={() => handleMobileNav("recap")}
        >
          <Share2 className="size-4" />
          <span>{t("tab_recap")}</span>
        </button>
      </nav>
    </div>
  );
}
