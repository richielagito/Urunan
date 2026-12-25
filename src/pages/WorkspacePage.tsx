import { useEffect, useState, useCallback, useRef } from "react";
import { Sparkles, Receipt, Copy, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useKrumStore } from "@/hooks/useKrumStore";
import KrumLogo from "@/components/KrumLogo";
import LanguageToggle from "@/components/LanguageToggle";
import WorkspaceSidebar from "@/components/WorkspaceSidebar";
import PhysicsCanvas from "@/components/PhysicsCanvas";
import ShareRecapCard from "@/components/ShareRecapCard";

export default function WorkspacePage() {
  const { t } = useTranslation();
  const store = useKrumStore();
  const [mobilePane, setMobilePane] = useState<"canvas" | "sidebar">("canvas");
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem("krum_has_visited", "true");
    } catch {
      // Ignore storage errors
    }
  }, []);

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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                store.cloneSharedBill();
                notify(t("duplicate_edit_btn"));
              }}
              className="krum-btn-primary py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Copy className="size-3.5" />
              <span>{t("duplicate_edit_btn")}</span>
            </button>
            <button
              type="button"
              onClick={() => store.createNewBill(t("new_bill_default"))}
              className="krum-btn-secondary py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="size-3.5" />
              <span>{t("create_new_bill_btn")}</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="krum-workspace krum-canvas-bg" data-mobile-pane={mobilePane}>
      {toast && (
        <div className="krum-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <WorkspaceSidebar
        bills={store.bills}
        activeBill={store.activeBill}
        split={store.split}
        selectedItemId={validSelectedItemId}
        geminiApiKey={store.geminiApiKey}
        canUndo={store.canUndo}
        shareDialogOpen={shareDialogOpen}
        onSetShareDialogOpen={setShareDialogOpen}
        onSelectItem={setSelectedItemId}
        onSetGeminiApiKey={store.setGeminiApiKey}
        onUndo={store.undo}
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
        onAddItem={store.addItem}
        onUpdateItem={store.updateItem}
        onDeleteItem={store.deleteItem}
        onAddParsedItems={store.addParsedItems}
        onToggleItemAll={store.splitItemWithAll}
        onSplitAllItems={store.splitAllItemsEqually}
        onSetTax={store.setTax}
        onSetServiceCharge={store.setServiceCharge}
        onSetDiscount={store.setDiscount}
        onSetOtherFees={store.setOtherFees}
        onAddParticipant={store.addParticipant}
        onUpdateParticipant={store.updateParticipant}
        onDeleteParticipant={store.deleteParticipant}
        onSetPayerId={store.setPayerId}
        onSetPaymentNote={store.setPaymentNote}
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
        onClearActiveBill={store.clearActiveBill}
        onOpenShareDialog={() => setShareDialogOpen(true)}
      />

      {/* Mobile Bottom Switcher */}
      <nav className="krum-mobile-nav" aria-label="Workspace view">
        <button
          type="button"
          onClick={() => setMobilePane("canvas")}
          className={
            mobilePane === "canvas"
              ? "krum-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
              : "krum-btn-secondary border-0 px-4 py-2 text-xs inline-flex items-center gap-1.5"
          }
        >
          <Sparkles className="size-3.5" />
          <span>{t("mob_canvas")}</span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("sidebar")}
          className={
            mobilePane === "sidebar"
              ? "krum-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
              : "krum-btn-secondary border-0 px-4 py-2 text-xs inline-flex items-center gap-1.5"
          }
        >
          <Receipt className="size-3.5" />
          <span>{t("mob_manage")}</span>
        </button>
      </nav>
    </main>
  );
}
