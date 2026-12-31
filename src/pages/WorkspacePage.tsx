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
  const [focusRequest, setFocusRequest] = useState<{
    tab: "items" | "crew";
    seq: number;
  }>({ tab: "items", seq: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const settingsInputRef = useRef<HTMLInputElement>(null);
  const shouldFocusApiKeyRef = useRef(false);

  useEffect(() => {
    if (showSettings && shouldFocusApiKeyRef.current) {
      settingsInputRef.current?.focus();
      shouldFocusApiKeyRef.current = false;
    }
  }, [showSettings]);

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

  const navigateToAddItem = useCallback(() => {
    setActiveTab("items");
    setMobileView("items");
    setLayoutMode((prev) => (prev === "canvas" ? "split" : prev));
    setFocusRequest((prev) => ({ tab: "items", seq: prev.seq + 1 }));
  }, []);

  const navigateToAddCrew = useCallback(() => {
    setActiveTab("crew");
    setMobileView("crew");
    setLayoutMode((prev) => (prev === "canvas" ? "split" : prev));
    setFocusRequest((prev) => ({ tab: "crew", seq: prev.seq + 1 }));
  }, []);

  const navigateToCanvas = useCallback(() => {
    setMobileView("canvas");
    setLayoutMode((prev) => (prev === "manage" ? "split" : prev));
  }, []);

  const navigateToRecap = useCallback(() => {
    setActiveTab("recap");
    setMobileView("recap");
    setLayoutMode((prev) => (prev === "canvas" ? "split" : prev));
  }, []);

  const handleLoadSampleBill = useCallback(() => {
    setSelectedItemId(null);
    store.loadSampleBill();
    notify(t("onboarding_sample_loaded"));
  }, [store, notify, t]);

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
              aria-label={t("home_tooltip")}
              className="bg-transparent border-0 p-0 cursor-pointer"
            >
              <KrumLogo size={28} />
            </button>
            <LanguageToggle />
          </div>

          <ShareRecapCard
            bill={store.activeBill}
            split={store.split}
            expandable
            showWatermark
            onCopyPayment={(text, isAccountNumber) => {
              if (navigator.clipboard?.writeText) {
                void navigator.clipboard.writeText(text).catch(() => {});
              }
              notify(
                isAccountNumber
                  ? t("copied_account_toast", { value: text })
                  : t("copied_payment")
              );
            }}
          />

          <p
            className="text-center text-xs"
            style={{ color: "var(--krum-muted)" }}
          >
            {t("expand_hint")}
          </p>

          {/* Unboxed side-by-side promo strip */}
          <div
            className="mt-1 pt-4 px-1 flex items-center justify-between gap-3"
            style={{ borderTop: "1px solid var(--krum-border)" }}
          >
            <div className="min-w-0 flex-1 text-left flex flex-col gap-0.5">
              <h2
                className="text-[13px] sm:text-sm font-extrabold tracking-tight leading-snug"
                style={{ color: "var(--krum-ink)" }}
              >
                {t("readonly_promo_title")}
              </h2>
              <p
                className="text-[11px] sm:text-xs inline-flex items-center gap-1 flex-wrap leading-snug"
                style={{ color: "var(--krum-muted)" }}
              >
                <span>{t("readonly_promo_desc_prefix")}</span>
                <KrumWordmark
                  withMark
                  markSize={13}
                  className="text-[11px] sm:text-xs ml-0.5"
                  style={{ color: "var(--krum-ink)" }}
                />
              </p>
            </div>

            <button
              type="button"
              onClick={() => store.createNewBill("")}
              className="krum-btn-primary py-2.5 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
            >
              <span>{t("readonly_promo_cta_prefix")}</span>
              <KrumWordmark className="text-xs" />
              <span>{t("readonly_promo_cta_suffix")}</span>
              <ArrowRight className="size-3.5" />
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
        onToggleSettings={() => {
          shouldFocusApiKeyRef.current = false;
          setShowSettings((prev) => !prev);
        }}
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

      {/* Collapsible Settings Panel (Language + API Key, accessible across all layout modes) */}
      {showSettings && (
        <div
          className="px-4 py-3 shrink-0"
          style={{
            background: "var(--krum-surface)",
            borderBottom: "1px solid var(--krum-border)",
          }}
        >
          <div className="max-w-3xl mx-auto flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold tracking-tight" style={{ color: "var(--krum-ink)" }}>
                {t("settings_panel_title")}
              </h3>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="krum-btn-secondary w-7 h-7 inline-flex items-center justify-center shrink-0"
                aria-label={t("share_dialog_close")}
              >
                <X className="size-3.5" />
              </button>
            </div>

            <div
              className="flex items-center justify-between gap-3 pt-2.5"
              style={{ borderTop: "1px solid var(--krum-border)" }}
            >
              <div className="min-w-0">
                <p className="text-xs font-bold" style={{ color: "var(--krum-ink)" }}>
                  {t("settings_lang_label")}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--krum-muted)" }}>
                  {t("settings_lang_desc")}
                </p>
              </div>
              <LanguageToggle />
            </div>

            <div
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5"
              style={{ borderTop: "1px solid var(--krum-border)" }}
            >
              <div className="min-w-0">
                <h4 className="text-xs font-bold">{t("settings_title")}</h4>
                <p
                  className="text-xs leading-relaxed mt-0.5"
                  style={{ color: "var(--krum-muted)" }}
                >
                  {t("settings_desc")}{" "}
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold underline underline-offset-2 whitespace-nowrap"
                    style={{ color: "var(--krum-accent)" }}
                  >
                    {t("settings_get_key_link")}
                  </a>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 sm:w-[320px]">
                <input
                  ref={settingsInputRef}
                  type="password"
                  value={store.geminiApiKey}
                  onChange={(e) => store.setGeminiApiKey(e.target.value)}
                  placeholder={t("settings_placeholder")}
                  aria-label={t("settings_placeholder")}
                  className="krum-input krum-mono flex-1 min-w-0"
                />
                {store.geminiApiKey && (
                  <button
                    type="button"
                    onClick={() => store.setGeminiApiKey("")}
                    className="krum-btn-secondary h-[var(--krum-control-h)] px-3 text-xs shrink-0"
                    style={{ color: "var(--krum-danger-fg)" }}
                  >
                    {t("settings_clear")}
                  </button>
                )}
              </div>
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
          itemsFocusSignal={focusRequest.tab === "items" ? focusRequest.seq : 0}
          crewFocusSignal={focusRequest.tab === "crew" ? focusRequest.seq : 0}
          onChangeTab={handleChangeTab}
          onGoToCanvas={navigateToCanvas}
          onSetShareDialogOpen={setShareDialogOpen}
          onRequireSettings={() => {
            shouldFocusApiKeyRef.current = true;
            setShowSettings(true);
          }}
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
          onStartAddItem={navigateToAddItem}
          onStartAddCrew={navigateToAddCrew}
          onLoadSampleBill={handleLoadSampleBill}
          onGoToRecap={navigateToRecap}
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
          className="krum-mobile-nav-item relative"
          aria-pressed={mobileView === "recap"}
          onClick={() => handleMobileNav("recap")}
        >
          <span className="relative inline-flex items-center justify-center">
            <Share2 className="size-4" />
            {store.split.isSplitComplete && (
              <span
                className="w-1.5 h-1.5 rounded-full absolute -top-0.5 -right-1.5"
                style={{ background: "var(--krum-success-fg)" }}
                aria-hidden="true"
              />
            )}
          </span>
          <span>{t("tab_recap")}</span>
        </button>
      </nav>
    </div>
  );
}
