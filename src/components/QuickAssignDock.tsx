import React from "react";
import { ArrowRight, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BillSession, ReceiptItem } from "@/types/bill";
import { formatRupiah, inferItemEmoji } from "@/lib/format";

interface QuickAssignDockProps {
  bill: BillSession;
  item: ReceiptItem;
  assignedIds: Set<string>;
  onClose: () => void;
  onToggleTether: (itemId: string, participantId: string) => void;
  onSplitItemWithAll: (itemId: string) => void;
  onClearItemTethers: (itemId: string) => void;
  onGoToCrew?: () => void;
}

export default function QuickAssignDock({
  bill,
  item,
  assignedIds,
  onClose,
  onToggleTether,
  onSplitItemWithAll,
  onClearItemTethers,
  onGoToCrew,
}: QuickAssignDockProps) {
  const { t } = useTranslation();

  return (
    <div className="absolute bottom-3 left-3 z-30 max-w-[min(520px,calc(100%-24px))]">
      <div className="krum-card-float p-3.5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base">{inferItemEmoji(item.name)}</span>
            <span className="font-bold text-sm truncate">{item.name}</span>
            <span
              className="krum-mono text-xs font-semibold shrink-0"
              style={{ color: "var(--krum-muted)" }}
            >
              {item.quantity}× · {formatRupiah(item.price * item.quantity)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="krum-btn-secondary w-7 h-7 inline-flex items-center justify-center shrink-0"
            aria-label={t("close_dock_aria")}
          >
            <X className="size-3.5" />
          </button>
        </div>

        {bill.participants.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <span style={{ color: "var(--krum-muted)" }}>
              {t("dock_no_friends")}
            </span>
            {onGoToCrew && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToCrew();
                }}
                className="krum-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 shrink-0"
              >
                <span>{t("next_step_add_crew_cta")}</span>
                <ArrowRight className="size-3.5" />
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5">
              {bill.participants.map((p) => {
                const active = assignedIds.has(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleTether(item.id, p.id)}
                    className="krum-assign-chip"
                    style={{ "--chip-color": p.color } as React.CSSProperties}
                  >
                    <span>{p.emoji}</span>
                    <span>{p.name}</span>
                    {active && <span style={{ color: p.color }}>✓</span>}
                  </button>
                );
              })}
            </div>

            <div
              className="flex items-center gap-2 pt-2"
              style={{ borderTop: "1px solid var(--krum-border)" }}
            >
              <button
                type="button"
                onClick={() => onSplitItemWithAll(item.id)}
                className="krum-btn-primary px-3 py-1.5 text-xs"
              >
                {t("split_all")}
              </button>
              <button
                type="button"
                onClick={() => onClearItemTethers(item.id)}
                className="krum-btn-secondary px-3 py-1.5 text-xs"
              >
                {t("clear_links_btn")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
