import { useState, useRef, useEffect, useLayoutEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Receipt, Users, Share2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  BillSession,
  CustomBadgeKey,
  FriendGroupPreset,
  SplitCalculation,
} from "@/types/bill";
import type { ParsedItem } from "@/lib/gemini";
import { buildShareTemplateText, buildFullShareMessage } from "@/lib/format";
import { toJpeg } from "@/lib/html-to-image";
import ItemsTab from "@/components/ItemsTab";
import CrewTab from "@/components/CrewTab";
import RecapTab from "@/components/RecapTab";
import ShareRecapCard from "@/components/ShareRecapCard";
import ShareDialog from "@/components/ShareDialog";

export type SidebarTab = "items" | "crew" | "recap";

interface WorkspaceSidebarProps {
  activeBill: BillSession;
  split: SplitCalculation;
  friendPresets: FriendGroupPreset[];
  activeTab: SidebarTab;
  isExpandedLayout: boolean;
  canDeleteBill: boolean;
  selectedItemId: string | null;
  geminiApiKey: string;
  shareDialogOpen: boolean;
  itemsFocusSignal?: number;
  crewFocusSignal?: number;
  onChangeTab: (tab: SidebarTab) => void;
  onGoToCanvas?: () => void;
  onSetShareDialogOpen: (open: boolean) => void;
  onRequireSettings: () => void;
  onSelectItem: (itemId: string | null) => void;
  onBillNameChange: (name: string) => void;
  onDeleteActiveBill: () => void;
  onAddItem: (name: string, price: number, quantity: number) => string;
  onUpdateItem: (id: string, name: string, price: number, quantity: number) => void;
  onDeleteItem: (id: string) => void;
  onAddParsedItems: (items: ParsedItem[]) => void;
  onToggleItemAll: (itemId: string) => void;
  onSplitAllItems: () => void;
  onSplitUnassignedItems: () => void;
  onSetTax: (value: number) => void;
  onSetServiceCharge: (value: number) => void;
  onSetDiscount: (value: number) => void;
  onSetOtherFees: (value: number) => void;
  onAddParticipant: (
    name: string,
    emoji: string,
    color: string,
    customBadgeKey?: CustomBadgeKey
  ) => void;
  onUpdateParticipant: (
    id: string,
    name: string,
    emoji: string,
    color: string,
    customBadgeKey?: CustomBadgeKey
  ) => void;
  onDeleteParticipant: (id: string) => void;
  onSavePreset: (name: string) => void;
  onApplyPreset: (presetId: string) => void;
  onDeletePreset: (presetId: string) => void;
  onSetPayerId: (id: string | null) => void;
  onSetPaymentNote: (note: string) => void;
  onToggleParticipantSettled: (participantId: string) => void;
  generateShareUrl: () => string;
  onNotify: (message: string) => void;
}

const TAB_KEYS: SidebarTab[] = ["items", "crew", "recap"];

async function rasterizeImagesForCapture(node: HTMLElement): Promise<() => void> {
  const images = Array.from(node.querySelectorAll("img"));
  const swapped: Array<{ img: HTMLImageElement; originalSrc: string }> = [];

  await Promise.all(
    images.map(async (img) => {
      try {
        if (!img.complete) {
          await new Promise<void>((resolve) => {
            const done = () => resolve();
            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
          });
        }
        await img.decode?.().catch(() => {});

        if (img.naturalWidth <= 0 || img.naturalHeight <= 0) return;

        const rect = img.getBoundingClientRect();
        let drawW = img.naturalWidth;
        let drawH = img.naturalHeight;
        if (rect.width > 0 && rect.height > 0) {
          const scale = Math.min(rect.width / img.naturalWidth, rect.height / img.naturalHeight);
          drawW = img.naturalWidth * scale;
          drawH = img.naturalHeight * scale;
        }

        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(drawW * 3));
        canvas.height = Math.max(1, Math.round(drawH * 3));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL("image/png");
        const originalSrc = img.getAttribute("src") ?? img.src;
        swapped.push({ img, originalSrc });
        img.src = pngUrl;
        await img.decode?.().catch(() => {});
      } catch {
        // Degrade gracefully in environments without canvas support
      }
    })
  );

  return () => {
    for (const { img, originalSrc } of swapped) {
      img.src = originalSrc;
    }
  };
}

export default function WorkspaceSidebar({
  activeBill,
  split,
  friendPresets,
  activeTab,
  isExpandedLayout,
  canDeleteBill,
  selectedItemId,
  geminiApiKey,
  shareDialogOpen,
  itemsFocusSignal = 0,
  crewFocusSignal = 0,
  onChangeTab,
  onGoToCanvas,
  onSetShareDialogOpen,
  onRequireSettings,
  onSelectItem,
  onBillNameChange,
  onDeleteActiveBill,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onAddParsedItems,
  onToggleItemAll,
  onSplitAllItems,
  onSplitUnassignedItems,
  onSetTax,
  onSetServiceCharge,
  onSetDiscount,
  onSetOtherFees,
  onAddParticipant,
  onUpdateParticipant,
  onDeleteParticipant,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
  onSetPayerId,
  onSetPaymentNote,
  onToggleParticipantSettled,
  generateShareUrl,
  onNotify,
}: WorkspaceSidebarProps) {
  const { t } = useTranslation();
  const [isDownloadingImage, setIsDownloadingImage] = useState(false);

  const captureRef = useRef<HTMLDivElement>(null);
  const itemsPanelRef = useRef<HTMLDivElement>(null);
  const crewPanelRef = useRef<HTMLDivElement>(null);
  const recapPanelRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<SidebarTab, HTMLButtonElement | null>>({
    items: null,
    crew: null,
    recap: null,
  });

  const onChangeTabRef = useRef(onChangeTab);
  useEffect(() => {
    onChangeTabRef.current = onChangeTab;
  }, [onChangeTab]);

  // Sync hidden="until-found" find-in-page beforematch events synchronously before child focus effects
  useLayoutEffect(() => {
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
      const onMatch = () => onChangeTabRef.current(key);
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
      onChangeTab(next);
      tabRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const next = TAB_KEYS[(idx - 1 + TAB_KEYS.length) % TAB_KEYS.length];
      onChangeTab(next);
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

  const handleShareBill = useCallback(async () => {
    const shareUrl = generateShareUrl();
    const labels = {
      total: t("total_bill"),
      transferTo: t("transfer_to"),
      openDetailsPrompt: t("share_details_prompt"),
      badgeLabel: (key: string) => t(`badge_${key}`),
    };
    const templateText = buildShareTemplateText(activeBill, split, labels);
    const fullMessage = buildFullShareMessage(activeBill, split, shareUrl, labels);

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: activeBill.billName ? `krum — ${activeBill.billName}` : "krum",
          text: `${templateText}\n`,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        // Fall through to WhatsApp Web + clipboard fallback
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(fullMessage).catch(() => {});
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(fullMessage)}`,
      "_blank",
      "noopener,noreferrer"
    );
    onNotify(t("share_wa_opened_toast"));
  }, [activeBill, split, generateShareUrl, onNotify, t]);

  const handleCopyLink = useCallback(() => {
    copyText(generateShareUrl(), t("copied_link"));
  }, [generateShareUrl, copyText, t]);

  const handleCopyPayment = useCallback(
    (text: string, isAccountNumber = false) => {
      copyText(
        text,
        isAccountNumber
          ? t("copied_account_toast", { value: text })
          : t("copied_payment")
      );
    },
    [copyText, t]
  );

  const handleDownloadImage = useCallback(async () => {
    if (!captureRef.current) return;
    setIsDownloadingImage(true);

    const slug = activeBill.billName
      ? activeBill.billName.toLowerCase().replace(/[^a-z0-9]+/g, "-")
      : "krum";
    const filename = `${slug}-recap.jpg`;

    let restoreImages: (() => void) | null = null;
    try {
      const node = captureRef.current;
      restoreImages = await rasterizeImagesForCapture(node);
      const dataUrl = await toJpeg(node, {
        width: node.offsetWidth,
        height: node.offsetHeight,
        style: {
          margin: "0",
          transform: "none",
        },
        quality: 0.95,
        backgroundColor: "#F5F4F0",
        cacheBust: true,
        pixelRatio: 2,
      });

      const link = document.createElement("a");
      link.download = filename;
      link.href = dataUrl;
      link.click();
      onNotify(t("downloaded_image_toast"));
    } catch {
      onNotify(t("download_image_error"));
    } finally {
      restoreImages?.();
      setIsDownloadingImage(false);
    }
  }, [activeBill.billName, onNotify, t]);

  const shareUrl = shareDialogOpen ? generateShareUrl() : "";

  return (
    <aside className="krum-sidebar krum-card" aria-label="Bill controls">
      {/* Desktop-only pill tab strip (hidden on mobile where bottom nav drives activeTab) */}
      <div
        className="krum-sidebar-tabstrip px-4 pt-3.5 pb-3"
        style={{ borderBottom: "1px solid var(--krum-border)" }}
      >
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
            onClick={() => onChangeTab("items")}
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
            onClick={() => onChangeTab("crew")}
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
            onClick={() => onChangeTab("recap")}
            onKeyDown={(e) => handleTabKeyDown(e, 2)}
            className="krum-tab"
          >
            <Share2 className="size-3.5" />
            <span>{t("tab_recap")}</span>
            {split.isSplitComplete && (
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ background: "var(--krum-success-fg)" }}
                aria-hidden="true"
              />
            )}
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
            split={split}
            selectedItemId={selectedItemId}
            geminiApiKey={geminiApiKey}
            isExpandedLayout={isExpandedLayout}
            canDeleteBill={canDeleteBill}
            focusSignal={itemsFocusSignal}
            onSelectItem={onSelectItem}
            onRequireSettings={onRequireSettings}
            onAddItem={onAddItem}
            onUpdateItem={onUpdateItem}
            onDeleteItem={onDeleteItem}
            onAddParsedItems={onAddParsedItems}
            onToggleItemAll={onToggleItemAll}
            onSplitAllItems={onSplitAllItems}
            onSplitUnassignedItems={onSplitUnassignedItems}
            onSetTax={onSetTax}
            onSetServiceCharge={onSetServiceCharge}
            onSetDiscount={onSetDiscount}
            onSetOtherFees={onSetOtherFees}
            onSetBillName={onBillNameChange}
            onDeleteActiveBill={onDeleteActiveBill}
            onNotify={onNotify}
            onGoToCrew={() => onChangeTab("crew")}
            onGoToCanvas={onGoToCanvas}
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
            friendPresets={friendPresets}
            isExpandedLayout={isExpandedLayout}
            focusSignal={crewFocusSignal}
            onAddParticipant={onAddParticipant}
            onUpdateParticipant={onUpdateParticipant}
            onDeleteParticipant={onDeleteParticipant}
            onSavePreset={onSavePreset}
            onApplyPreset={onApplyPreset}
            onDeletePreset={onDeletePreset}
            onSetPayerId={onSetPayerId}
            onSetPaymentNote={onSetPaymentNote}
            onGoToItems={() => onChangeTab("items")}
            onGoToCanvas={onGoToCanvas}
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
            isDownloadingImage={isDownloadingImage}
            isExpandedLayout={isExpandedLayout}
            onShareBill={handleShareBill}
            onDownloadImage={handleDownloadImage}
            onCopyLink={handleCopyLink}
            onOpenQrDialog={() => onSetShareDialogOpen(true)}
            onCopyPayment={handleCopyPayment}
            onToggleParticipantSettled={onToggleParticipantSettled}
            onGoToItems={() => onChangeTab("items")}
            onGoToCrew={() => onChangeTab("crew")}
            onGoToCanvas={onGoToCanvas}
            onSplitUnassignedItems={onSplitUnassignedItems}
          />
        </div>
      </div>

      {typeof document !== "undefined" &&
        createPortal(
          <>
            <ShareDialog
              open={shareDialogOpen}
              shareUrl={shareUrl}
              isDownloadingImage={isDownloadingImage}
              onClose={() => onSetShareDialogOpen(false)}
              onCopyLink={handleCopyLink}
              onShareBill={handleShareBill}
              onDownloadImage={handleDownloadImage}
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
                  isStaticExport
                />
              </div>
            </div>
          </>,
          document.body
        )}
    </aside>
  );
}
