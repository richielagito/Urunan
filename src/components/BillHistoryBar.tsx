import { Plus, Trash2, Store, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BillSession } from "@/types/bill";

interface BillHistoryBarProps {
  bills: BillSession[];
  activeBill: BillSession;
  onSwitchBill: (id: string) => void;
  onCreateBill: (title?: string) => void;
  onDeleteBill: (id: string) => void;
  onBillNameChange: (name: string) => void;
}

export default function BillHistoryBar({
  bills,
  activeBill,
  onSwitchBill,
  onCreateBill,
  onDeleteBill,
  onBillNameChange,
}: BillHistoryBarProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1.5">
        <label htmlFor="krum-bill-switcher" className="sr-only">
          {t("bill_aria")}
        </label>
        <select
          id="krum-bill-switcher"
          className="krum-input py-1.5 text-xs font-semibold flex-1 min-w-0"
          value={activeBill.id}
          onChange={(e) => onSwitchBill(e.target.value)}
        >
          {bills.map((bill) => (
            <option key={bill.id} value={bill.id}>
              {bill.billName.trim() || t("new_bill_default")}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => onCreateBill(t("new_bill_default"))}
          className="krum-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
        >
          <Plus className="size-3.5" />
          <span>{t("new_bill")}</span>
        </button>

        {bills.length > 1 && (
          <button
            type="button"
            onClick={() => onDeleteBill(activeBill.id)}
            className="krum-btn-secondary w-8 h-8 inline-flex items-center justify-center shrink-0"
            style={{ color: "var(--krum-muted)" }}
            aria-label={t("delete_bill_aria")}
            title={t("delete_bill_aria")}
          >
            <Trash2 className="size-3.5" />
          </button>
        )}
      </div>

      <div
        className="flex items-center gap-2 px-3 py-1.5"
        style={{
          background: "var(--krum-surface-subtle)",
          borderRadius: "var(--krum-radius-sm)",
          border: "1px solid var(--krum-border)",
        }}
      >
        <Store className="size-4 shrink-0" style={{ color: "var(--krum-accent)" }} />
        <input
          type="text"
          value={activeBill.billName}
          onChange={(e) => onBillNameChange(e.target.value)}
          placeholder={t("bill_placeholder")}
          aria-label={t("bill_aria")}
          className="flex-1 min-w-0 bg-transparent border-0 text-sm font-bold outline-none"
          style={{ color: "var(--krum-ink)" }}
        />
        {activeBill.billName && (
          <button
            type="button"
            onClick={() => onBillNameChange("")}
            className="bg-transparent border-0 p-0.5 cursor-pointer rounded-full"
            style={{ color: "var(--krum-muted)" }}
            aria-label="Clear bill name"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
