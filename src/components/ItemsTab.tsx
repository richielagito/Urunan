import React, { useState } from "react";
import { Plus, Trash2, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BillSession } from "@/types/bill";
import type { ParsedItem } from "@/lib/gemini";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
  inferItemEmoji,
} from "@/lib/format";
import ReceiptScanner from "@/components/ReceiptScanner";

interface ItemsTabProps {
  bill: BillSession;
  selectedItemId: string | null;
  geminiApiKey: string;
  onSelectItem: (itemId: string | null) => void;
  onRequireSettings: () => void;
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
  onSetBillName: (value: string) => void;
  onNotify: (message: string) => void;
}

export default function ItemsTab({
  bill,
  selectedItemId,
  geminiApiKey,
  onSelectItem,
  onRequireSettings,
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
  onSetBillName,
  onNotify,
}: ItemsTabProps) {
  const { t } = useTranslation();
  const [newName, setNewName] = useState("");
  const [newQty, setNewQty] = useState("1");
  const [newPrice, setNewPrice] = useState("");
  const [draftQty, setDraftQty] = useState<{ id: string; value: string } | null>(null);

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
    if (createdId) onSelectItem(createdId);
  };

  const netExtras =
    bill.tax + bill.serviceCharge + bill.otherFees - bill.discount;

  return (
    <div className="p-4 flex flex-col gap-4">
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
      />

      {/* Add Item Form */}
      <form
        onSubmit={handleAddSubmit}
        className="p-3 flex flex-col gap-2.5"
        style={{
          background: "var(--krum-surface-subtle)",
          border: "1px solid var(--krum-border)",
          borderRadius: "var(--krum-radius-md)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold" style={{ color: "var(--krum-ink)" }}>
            {t("add_item_title")}
          </h3>
          {bill.items.length > 0 && bill.participants.length > 0 && (
            <button
              type="button"
              onClick={onSplitAllItems}
              className="text-xs font-semibold bg-transparent border-0 cursor-pointer underline"
              style={{ color: "var(--krum-accent)" }}
            >
              {t("split_all_items")}
            </button>
          )}
        </div>

        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={t("item_name_placeholder")}
          aria-label={t("item_name_aria")}
          className="krum-input py-2"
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
              className="krum-input krum-mono py-2 pl-6 pr-2 text-center"
            />
          </div>

          <div className="relative flex items-center">
            <span
              className="absolute left-2.5 text-xs font-medium pointer-events-none select-none"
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
              className="krum-input krum-mono py-2 pl-8 pr-2.5"
            />
          </div>

          <button
            type="submit"
            className="krum-btn-primary h-9 px-3.5 inline-flex items-center justify-center gap-1 text-xs"
            aria-label={t("add_btn")}
          >
            <Plus className="size-4" />
            <span className="hidden sm:inline">{t("add_btn")}</span>
          </button>
        </div>
      </form>

      {/* Items List */}
      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-bold px-0.5" style={{ color: "var(--krum-muted)" }}>
          {t("items_list_title")} ({bill.items.length})
        </h3>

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
              const splitCount = assignedParticipants.length;
              const allLinked =
                bill.participants.length > 0 &&
                splitCount === bill.participants.length;
              const isSelected = selectedItemId === item.id;
              const lineTotal = item.price * item.quantity;

              return (
                <div
                  key={item.id}
                  data-selected={isSelected}
                  className="krum-item-card flex flex-col gap-2"
                >
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectItem(isSelected ? null : item.id)}
                      className="text-lg leading-none mt-0.5 bg-transparent border-0 p-0 cursor-pointer shrink-0"
                      aria-label={`Select ${item.name}`}
                      title={item.name}
                    >
                      {inferItemEmoji(item.name)}
                    </button>

                    <div className="flex-1 min-w-0 flex flex-col gap-1">
                      <input
                        type="text"
                        value={item.name}
                        aria-label={t("item_name_aria")}
                        onChange={(e) =>
                          onUpdateItem(
                            item.id,
                            e.target.value,
                            item.price,
                            item.quantity
                          )
                        }
                        className="krum-inline-input font-bold text-sm w-full"
                      />

                      <div className="flex items-center flex-wrap gap-2 text-xs">
                        <div className="inline-flex items-center gap-0.5">
                          <span style={{ color: "var(--krum-muted)" }}>×</span>
                          <input
                            type="number"
                            min="1"
                            aria-label={t("item_qty_aria")}
                            value={
                              draftQty?.id === item.id
                                ? draftQty.value
                                : item.quantity
                            }
                            onFocus={() =>
                              setDraftQty({
                                id: item.id,
                                value: String(item.quantity),
                              })
                            }
                            onChange={(e) =>
                              setDraftQty({ id: item.id, value: e.target.value })
                            }
                            onBlur={() => {
                              const parsed = parseInt(draftQty?.value ?? "", 10);
                              const nextQty =
                                Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
                              onUpdateItem(
                                item.id,
                                item.name,
                                item.price,
                                nextQty
                              );
                              setDraftQty(null);
                            }}
                            className="krum-inline-input krum-mono w-10 text-center font-medium"
                            style={{ color: "var(--krum-muted)" }}
                          />
                        </div>

                        <div className="inline-flex items-center gap-0.5">
                          <span style={{ color: "var(--krum-muted)" }}>Rp</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={t("item_price_aria")}
                            value={formatRupiahInput(item.price)}
                            onChange={(e) =>
                              onUpdateItem(
                                item.id,
                                item.name,
                                parseRupiahInput(e.target.value),
                                item.quantity
                              )
                            }
                            className="krum-inline-input krum-mono w-24 font-bold"
                          />
                        </div>

                        {splitCount > 1 && (
                          <span
                            className="krum-mono text-xs"
                            style={{ color: "var(--krum-muted)" }}
                          >
                            ({formatRupiah(lineTotal / splitCount)}/
                            {t("each_short")})
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      className="bg-transparent border-0 p-1 rounded-full cursor-pointer shrink-0 opacity-60 hover:opacity-100"
                      style={{ color: "var(--krum-muted)" }}
                      aria-label={t("delete_item_aria")}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>

                  <div
                    className="flex items-center justify-between gap-2 pt-2 flex-wrap"
                    style={{ borderTop: "1px solid var(--krum-border)" }}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectItem(isSelected ? null : item.id)}
                      className="flex items-center gap-1 bg-transparent border-0 p-0 cursor-pointer flex-wrap"
                    >
                      {splitCount === 0 ? (
                        <span
                          className="text-xs font-semibold px-2 py-0.5 rounded-full"
                          style={{
                            background: "var(--krum-warn-bg)",
                            color: "var(--krum-warn-fg)",
                          }}
                        >
                          {t("unassigned")}
                        </span>
                      ) : (
                        assignedParticipants.map((p) => (
                          <span
                            key={p.id}
                            title={p.name}
                            className="w-6 h-6 rounded-full inline-flex items-center justify-center text-xs"
                            style={{
                              background: `color-mix(in srgb, ${p.color} 14%, #FFFFFF)`,
                              border: `1.5px solid ${p.color}`,
                            }}
                          >
                            {p.emoji}
                          </span>
                        ))
                      )}
                    </button>

                    {bill.participants.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onToggleItemAll(item.id)}
                        className="krum-btn-secondary px-2.5 py-1 text-xs inline-flex items-center gap-1"
                        style={
                          allLinked
                            ? {
                                background: "var(--krum-success-bg)",
                                color: "var(--krum-success-fg)",
                                borderColor: "transparent",
                              }
                            : undefined
                        }
                      >
                        {allLinked && <Check className="size-3" />}
                        <span>{t("split_all")}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tax, Service, Discount & Other Fees */}
      <div
        className="p-3.5 flex flex-col gap-3"
        style={{
          background: "var(--krum-surface)",
          border: "1px solid var(--krum-border)",
          borderRadius: "var(--krum-radius-md)",
        }}
      >
        <h3 className="text-xs font-bold" style={{ color: "var(--krum-ink)" }}>
          {t("charges_title")}
        </h3>

        <div className="grid grid-cols-2 gap-2.5">
          {[
            {
              id: "krum-tax",
              label: t("tax_label"),
              value: bill.tax,
              onChange: onSetTax,
            },
            {
              id: "krum-service",
              label: t("service_label"),
              value: bill.serviceCharge,
              onChange: onSetServiceCharge,
            },
            {
              id: "krum-discount",
              label: t("discount_label"),
              value: bill.discount,
              onChange: onSetDiscount,
            },
            {
              id: "krum-other",
              label: t("other_fees_label"),
              value: bill.otherFees,
              onChange: onSetOtherFees,
            },
          ].map((field) => (
            <label key={field.id} htmlFor={field.id} className="flex flex-col gap-1">
              <span
                className="text-xs font-medium"
                style={{ color: "var(--krum-muted)" }}
              >
                {field.label}
              </span>
              <div className="relative flex items-center">
                <span
                  className="absolute left-2.5 text-xs pointer-events-none select-none"
                  style={{ color: "var(--krum-muted)" }}
                >
                  Rp
                </span>
                <input
                  id={field.id}
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={formatRupiahInput(field.value)}
                  onChange={(e) =>
                    field.onChange(parseRupiahInput(e.target.value))
                  }
                  className="krum-input krum-mono py-1.5 pl-8 pr-2 text-xs"
                  style={
                    field.id === "krum-discount" && field.value > 0
                      ? { color: "var(--krum-success-fg)", fontWeight: 700 }
                      : undefined
                  }
                />
              </div>
            </label>
          ))}
        </div>

        {netExtras !== 0 && (
          <div
            className="pt-2 flex items-center justify-between text-xs font-semibold"
            style={{
              borderTop: "1px solid var(--krum-border)",
              color: "var(--krum-muted)",
            }}
          >
            <span>{t("additions_total")}</span>
            <span className="krum-mono" style={{ color: "var(--krum-ink)" }}>
              {netExtras > 0 ? `+${formatRupiah(netExtras)}` : formatRupiah(netExtras)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
