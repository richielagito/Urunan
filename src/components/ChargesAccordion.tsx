import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BillSession } from "@/types/bill";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
} from "@/lib/format";

interface ChargesAccordionProps {
  bill: BillSession;
  itemSubtotal: number;
  defaultOpen?: boolean;
  onSetTax: (value: number) => void;
  onSetServiceCharge: (value: number) => void;
  onSetDiscount: (value: number) => void;
  onSetOtherFees: (value: number) => void;
}

export default function ChargesAccordion({
  bill,
  itemSubtotal,
  defaultOpen = false,
  onSetTax,
  onSetServiceCharge,
  onSetDiscount,
  onSetOtherFees,
}: ChargesAccordionProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(defaultOpen);

  const netExtras =
    bill.tax + bill.serviceCharge + bill.otherFees - bill.discount;

  const summaryText =
    netExtras === 0
      ? t("charges_summary_zero")
      : netExtras > 0
        ? `+${formatRupiah(netExtras)}`
        : formatRupiah(netExtras);

  return (
    <div
      style={{
        background: "var(--krum-surface)",
        border: "1px solid var(--krum-border)",
        borderRadius: "var(--krum-radius-md)",
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full px-3.5 py-3 flex items-center justify-between gap-2 bg-transparent border-0 cursor-pointer text-left"
      >
        <span className="text-xs font-bold" style={{ color: "var(--krum-ink)" }}>
          {t("charges_title")}
        </span>
        <span className="inline-flex items-center gap-2 shrink-0">
          <span
            className="krum-mono text-xs font-semibold"
            style={{
              color:
                netExtras < 0
                  ? "var(--krum-success-fg)"
                  : "var(--krum-muted)",
            }}
          >
            {summaryText}
          </span>
          <ChevronDown
            className={`size-4 transition-transform ${open ? "rotate-180" : ""}`}
            style={{ color: "var(--krum-muted)" }}
          />
        </span>
      </button>

      {open && (
        <div
          className="px-3.5 pb-3.5 pt-2 flex flex-col gap-3"
          style={{ borderTop: "1px solid var(--krum-border)" }}
        >
          <div className="grid grid-cols-2 gap-2.5 items-end">
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-col items-start gap-1">
                <label
                  htmlFor="krum-tax"
                  className="text-xs font-medium whitespace-nowrap"
                  style={{ color: "var(--krum-muted)" }}
                >
                  {t("tax_label")}
                </label>
                {itemSubtotal > 0 && (
                  <div className="inline-flex flex-wrap gap-1">
                    <button
                      type="button"
                      className="krum-chip whitespace-nowrap"
                      onClick={() => onSetTax(Math.round(itemSubtotal * 0.1))}
                    >
                      {t("preset_pb1")}
                    </button>
                    <button
                      type="button"
                      className="krum-chip whitespace-nowrap"
                      onClick={() => onSetTax(Math.round(itemSubtotal * 0.11))}
                    >
                      {t("preset_ppn")}
                    </button>
                  </div>
                )}
              </div>
              <div className="relative flex items-center">
                <span
                  className="absolute left-3 text-xs pointer-events-none select-none"
                  style={{ color: "var(--krum-muted)" }}
                >
                  Rp
                </span>
                <input
                  id="krum-tax"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={formatRupiahInput(bill.tax)}
                  onChange={(e) => onSetTax(parseRupiahInput(e.target.value))}
                  className="krum-input krum-mono pl-9 pr-3"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex flex-col items-start gap-1">
                <label
                  htmlFor="krum-service"
                  className="text-xs font-medium whitespace-nowrap"
                  style={{ color: "var(--krum-muted)" }}
                >
                  {t("service_label")}
                </label>
                {itemSubtotal > 0 && (
                  <div className="inline-flex flex-wrap gap-1">
                    <button
                      type="button"
                      className="krum-chip whitespace-nowrap"
                      onClick={() =>
                        onSetServiceCharge(Math.round(itemSubtotal * 0.05))
                      }
                    >
                      {t("preset_svc_5")}
                    </button>
                    <button
                      type="button"
                      className="krum-chip whitespace-nowrap"
                      onClick={() =>
                        onSetServiceCharge(Math.round(itemSubtotal * 0.07))
                      }
                    >
                      {t("preset_svc_7")}
                    </button>
                  </div>
                )}
              </div>
              <div className="relative flex items-center">
                <span
                  className="absolute left-3 text-xs pointer-events-none select-none"
                  style={{ color: "var(--krum-muted)" }}
                >
                  Rp
                </span>
                <input
                  id="krum-service"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={formatRupiahInput(bill.serviceCharge)}
                  onChange={(e) =>
                    onSetServiceCharge(parseRupiahInput(e.target.value))
                  }
                  className="krum-input krum-mono pl-9 pr-3"
                />
              </div>
            </div>

            <label htmlFor="krum-discount" className="flex flex-col gap-1">
              <span
                className="text-xs font-medium"
                style={{ color: "var(--krum-muted)" }}
              >
                {t("discount_label")}
              </span>
              <div className="relative flex items-center">
                <span
                  className="absolute left-3 text-xs pointer-events-none select-none"
                  style={{ color: "var(--krum-muted)" }}
                >
                  Rp
                </span>
                <input
                  id="krum-discount"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={formatRupiahInput(bill.discount)}
                  onChange={(e) =>
                    onSetDiscount(parseRupiahInput(e.target.value))
                  }
                  className="krum-input krum-mono pl-9 pr-3"
                  style={
                    bill.discount > 0
                      ? { color: "var(--krum-success-fg)", fontWeight: 700 }
                      : undefined
                  }
                />
              </div>
            </label>

            <label htmlFor="krum-other" className="flex flex-col gap-1">
              <span
                className="text-xs font-medium"
                style={{ color: "var(--krum-muted)" }}
              >
                {t("other_fees_label")}
              </span>
              <div className="relative flex items-center">
                <span
                  className="absolute left-3 text-xs pointer-events-none select-none"
                  style={{ color: "var(--krum-muted)" }}
                >
                  Rp
                </span>
                <input
                  id="krum-other"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={formatRupiahInput(bill.otherFees)}
                  onChange={(e) =>
                    onSetOtherFees(parseRupiahInput(e.target.value))
                  }
                  className="krum-input krum-mono pl-9 pr-3"
                />
              </div>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
