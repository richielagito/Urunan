import { useState } from "react";
import { Trash2, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Participant, ReceiptItem } from "@/types/bill";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
  inferItemEmoji,
} from "@/lib/format";

interface ItemCardProps {
  item: ReceiptItem;
  participants: Participant[];
  assignedParticipants: Participant[];
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (name: string, price: number, quantity: number) => void;
  onDelete: () => void;
  onToggleAll: () => void;
}

export default function ItemCard({
  item,
  participants,
  assignedParticipants,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
  onToggleAll,
}: ItemCardProps) {
  const { t } = useTranslation();
  const [draftQty, setDraftQty] = useState<string | null>(null);

  const splitCount = assignedParticipants.length;
  const allLinked =
    participants.length > 0 && splitCount === participants.length;
  const lineTotal = item.price * item.quantity;

  return (
    <div
      data-selected={isSelected}
      className="krum-item-card flex flex-col gap-2"
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={onSelect}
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
            onChange={(e) => onUpdate(e.target.value, item.price, item.quantity)}
            className="krum-inline-input font-bold text-sm w-full"
          />

          <div className="flex items-center flex-wrap gap-2 text-xs">
            <div className="inline-flex items-center gap-0.5">
              <span style={{ color: "var(--krum-muted)" }}>×</span>
              <input
                type="number"
                min="1"
                aria-label={t("item_qty_aria")}
                value={draftQty ?? item.quantity}
                onFocus={() => setDraftQty(String(item.quantity))}
                onChange={(e) => setDraftQty(e.target.value)}
                onBlur={() => {
                  const parsed = parseInt(draftQty ?? "", 10);
                  const nextQty =
                    Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
                  onUpdate(item.name, item.price, nextQty);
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
                  onUpdate(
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
                ({formatRupiah(lineTotal / splitCount)}/{t("each_short")})
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onDelete}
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
          onClick={onSelect}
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

        {participants.length > 0 && (
          <button
            type="button"
            onClick={onToggleAll}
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
}
