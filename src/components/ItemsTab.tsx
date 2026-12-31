import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BillSession, SplitCalculation } from "@/types/bill";
import type { ParsedItem } from "@/lib/gemini";
import { formatRupiahInput, parseRupiahInput } from "@/lib/format";
import ReceiptScanner from "@/components/ReceiptScanner";
import ItemCard from "@/components/ItemCard";
import ChargesAccordion from "@/components/ChargesAccordion";

interface ItemsTabProps {
  bill: BillSession;
  split: SplitCalculation;
  selectedItemId: string | null;
  geminiApiKey: string;
  isExpandedLayout?: boolean;
  canDeleteBill?: boolean;
  focusSignal?: number;
  onSelectItem: (itemId: string | null) => void;
  onRequireSettings: () => void;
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
  onSetBillName: (value: string) => void;
  onDeleteActiveBill?: () => void;
  onNotify: (message: string) => void;
  onGoToCrew?: () => void;
  onGoToCanvas?: () => void;
}

export default function ItemsTab({
  bill,
  split,
  selectedItemId,
  geminiApiKey,
  isExpandedLayout = false,
  canDeleteBill = false,
  focusSignal = 0,
  onSelectItem,
  onRequireSettings,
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
  onSetBillName,
  onDeleteActiveBill,
  onNotify,
  onGoToCrew,
  onGoToCanvas,
}: ItemsTabProps) {
  const { t } = useTranslation();
  const [newName, setNewName] = useState("");
  const [newQty, setNewQty] = useState("1");
  const [newPrice, setNewPrice] = useState("");
  const itemNameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusSignal > 0) {
      itemNameInputRef.current?.focus();
    }
  }, [focusSignal]);

  const hasExtras =
    bill.tax > 0 ||
    bill.serviceCharge > 0 ||
    bill.discount > 0 ||
    bill.otherFees > 0;
  const showCharges = bill.items.length > 0 || hasExtras;

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const parsedPrice = parseRupiahInput(newPrice);
    const parsedQty = Math.max(1, parseInt(newQty, 10) || 1);
    if (!cleanName || parsedPrice <= 0) return;

    const createdId = onAddItem(cleanName, parsedPrice, parsedQty);
    setNewName("");
    setNewQty("1");
    setNewPrice("");
    if (createdId && bill.participants.length > 0) onSelectItem(createdId);
    itemNameInputRef.current?.focus();
  };

  const quickAddBlock = (
    <div className="flex flex-col gap-3">
      <ReceiptScanner
        geminiApiKey={geminiApiKey}
        billName={bill.billName}
        onRequireSettings={onRequireSettings}
        onParsedItems={onAddParsedItems}
        onTaxDetected={onSetTax}
        onServiceDetected={onSetServiceCharge}
        onDiscountDetected={onSetDiscount}
        onOtherFeesDetected={onSetOtherFees}
        onBillNameDetected={onSetBillName}
        onNotify={onNotify}
        renderIdle={(scanTrigger) => (
          <form onSubmit={handleAddSubmit} className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold" style={{ color: "var(--krum-ink)" }}>
                {t("add_item_title")}
              </h3>
              {scanTrigger}
            </div>

            <input
              ref={itemNameInputRef}
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={t("item_name_placeholder")}
              aria-label={t("item_name_aria")}
              className="krum-input"
            />

            <div className="grid grid-cols-[68px_1fr_auto] gap-2 items-center">
              <div className="relative flex items-center">
                <span
                  className="absolute left-2.5 text-xs pointer-events-none select-none"
                  style={{ color: "var(--krum-muted)" }}
                >
                  ×
                </span>
                <input
                  type="number"
                  min="1"
                  value={newQty}
                  onChange={(e) => setNewQty(e.target.value)}
                  aria-label={t("item_qty_aria")}
                  className="krum-input krum-mono pl-6 pr-1.5 text-center"
                />
              </div>

              <div className="relative flex items-center">
                <span
                  className="absolute left-3 text-xs font-medium pointer-events-none select-none"
                  style={{ color: "var(--krum-muted)" }}
                >
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatRupiahInput(newPrice)}
                  onChange={(e) =>
                    setNewPrice(parseRupiahInput(e.target.value).toString())
                  }
                  placeholder={t("item_price_placeholder")}
                  aria-label={t("item_price_aria")}
                  className="krum-input krum-mono pl-9 pr-3"
                />
              </div>

              <button
                type="submit"
                className="krum-btn-primary h-[var(--krum-control-h)] px-4 inline-flex items-center justify-center gap-1 text-xs"
                aria-label={t("add_btn")}
              >
                <Plus className="size-4" />
                <span>{t("add_btn")}</span>
              </button>
            </div>
          </form>
        )}
      />

      {showCharges && (
        <ChargesAccordion
          bill={bill}
          itemSubtotal={split.itemSubtotal}
          defaultOpen={isExpandedLayout}
          onSetTax={onSetTax}
          onSetServiceCharge={onSetServiceCharge}
          onSetDiscount={onSetDiscount}
          onSetOtherFees={onSetOtherFees}
        />
      )}
    </div>
  );

  const nextStepStrip =
    bill.items.length > 0 && bill.participants.length === 0 && onGoToCrew ? (
      <div className="krum-next-step-strip">
        <span className="text-xs font-semibold" style={{ color: "var(--krum-ink)" }}>
          {t("items_next_crew_hint", { count: bill.items.length })}
        </span>
        <button
          type="button"
          onClick={onGoToCrew}
          className="krum-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
        >
          <span>{t("next_step_add_crew_cta")}</span>
          <ArrowRight className="size-3.5" />
        </button>
      </div>
    ) : bill.items.length > 0 &&
      bill.participants.length > 0 &&
      split.unassignedItemCount > 0 &&
      onGoToCanvas ? (
      <div className="krum-next-step-strip min-[900px]:hidden">
        <span className="text-xs font-semibold" style={{ color: "var(--krum-ink)" }}>
          {t("items_next_canvas_hint", { count: split.unassignedItemCount })}
        </span>
        <button
          type="button"
          onClick={onGoToCanvas}
          className="krum-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
        >
          <span>{t("next_step_go_canvas_cta")}</span>
          <ArrowRight className="size-3.5" />
        </button>
      </div>
    ) : null;

  const itemsListBlock = (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 px-0.5 flex-wrap">
        <h3 className="text-xs font-bold" style={{ color: "var(--krum-muted)" }}>
          {t("items_list_title")} ({bill.items.length})
        </h3>
        {bill.items.length > 0 && bill.participants.length > 0 && (
          <div className="flex items-center gap-2">
            {split.unassignedItemCount > 0 && (
              <button
                type="button"
                onClick={onSplitUnassignedItems}
                className="text-xs font-semibold bg-transparent border-0 cursor-pointer underline"
                style={{ color: "var(--krum-warn-fg)" }}
              >
                {t("split_unassigned_btn")} ({split.unassignedItemCount})
              </button>
            )}
            <button
              type="button"
              onClick={onSplitAllItems}
              className="text-xs font-semibold bg-transparent border-0 cursor-pointer underline"
              style={{ color: "var(--krum-accent)" }}
            >
              {t("split_all_items")}
            </button>
          </div>
        )}
      </div>

      {bill.items.length === 0 ? (
        <div
          className="p-5 text-center text-xs"
          style={{
            color: "var(--krum-muted)",
            border: "1px dashed var(--krum-border-strong)",
            borderRadius: "var(--krum-radius-md)",
          }}
        >
          {t("no_items_desc")}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {bill.items.map((item) => {
            const tether = bill.tethers.find((th) => th.itemId === item.id);
            const assignedSet = new Set(tether?.participantIds ?? []);
            const assignedParticipants = tether
              ? bill.participants.filter((p) => assignedSet.has(p.id))
              : [];

            return (
              <ItemCard
                key={item.id}
                item={item}
                participants={bill.participants}
                assignedParticipants={assignedParticipants}
                isSelected={selectedItemId === item.id}
                onSelect={() =>
                  onSelectItem(selectedItemId === item.id ? null : item.id)
                }
                onUpdate={(name, price, qty) =>
                  onUpdateItem(item.id, name, price, qty)
                }
                onDelete={() => onDeleteItem(item.id)}
                onToggleAll={() => onToggleItemAll(item.id)}
              />
            );
          })}
        </div>
      )}
    </div>
  );

  const mobileDeleteBlock =
    canDeleteBill && onDeleteActiveBill ? (
      <div className="sm:hidden pt-1">
        <button
          type="button"
          onClick={onDeleteActiveBill}
          className="krum-btn-secondary w-full py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5"
          style={{ color: "var(--krum-danger-fg)" }}
        >
          <Trash2 className="size-3.5" />
          <span>{t("delete_bill_aria")}</span>
        </button>
      </div>
    ) : null;

  if (isExpandedLayout) {
    return (
      <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr] gap-5 items-start">
        <div className="flex flex-col gap-4">
          {itemsListBlock}
          {nextStepStrip}
        </div>
        {quickAddBlock}
      </div>
    );
  }

  return (
    <div className="p-4 flex flex-col gap-4">
      {quickAddBlock}
      {itemsListBlock}
      {nextStepStrip}
      {mobileDeleteBlock}
    </div>
  );
}
