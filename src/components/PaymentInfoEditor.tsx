import { useId, useState } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  BANK_PROVIDERS,
  EWALLET_PROVIDERS,
  composePaymentNote,
  decomposePaymentNote,
  formatAccountNumber,
  getPaymentProviderMeta,
  type PaymentProviderChoice,
  type StructuredPaymentInput,
} from "@/lib/paymentInfo";
import BankLogoBadge from "@/components/BankLogoBadge";

interface PaymentInfoEditorProps {
  initialNote: string;
  payerName: string;
  onChange: (formattedNote: string) => void;
}

export default function PaymentInfoEditor({
  initialNote,
  payerName,
  onChange,
}: PaymentInfoEditorProps) {
  const { t } = useTranslation();
  const baseId = useId();
  const bankId = `${baseId}-bank`;
  const customBankId = `${baseId}-custom-bank`;
  const accountId = `${baseId}-account`;
  const holderId = `${baseId}-holder`;

  const [fields, setFields] = useState<StructuredPaymentInput>(() =>
    decomposePaymentNote(initialNote)
  );

  const updateFields = (patch: Partial<StructuredPaymentInput>) => {
    const next: StructuredPaymentInput = { ...fields, ...patch };
    setFields(next);
    onChange(composePaymentNote(next));
  };

  const handleClear = () => {
    const empty: StructuredPaymentInput = {
      provider: "",
      customBankName: "",
      accountNumber: "",
      accountHolder: "",
    };
    setFields(empty);
    onChange("");
  };

  const composed = composePaymentNote(fields);
  const logoProvider =
    fields.provider !== "" && fields.provider !== "other" ? fields.provider : null;
  const isQris = fields.provider === "qris";
  const displayedAccount = isQris
    ? fields.accountNumber
    : formatAccountNumber(fields.accountNumber, fields.provider);

  const hasAnyValue = Boolean(
    fields.provider || fields.customBankName || fields.accountNumber || fields.accountHolder
  );

  return (
    <div className="flex flex-col gap-2.5">
      <div className="text-xs font-medium" style={{ color: "var(--krum-muted)" }}>
        {t("payment_note_label")}
      </div>

      {/* Bank / E-Wallet selector paired with live logo */}
      <div className="flex flex-col gap-1">
        <label
          htmlFor={bankId}
          className="text-[11px] font-semibold"
          style={{ color: "var(--krum-muted)" }}
        >
          {t("payment_bank_label")}
        </label>
        <div className="flex items-center gap-2">
          <BankLogoBadge provider={logoProvider} />
          <select
            id={bankId}
            name="payment-bank"
            value={fields.provider}
            onChange={(e) => {
              const nextProvider = e.target.value as PaymentProviderChoice;
              updateFields({
                provider: nextProvider,
                customBankName:
                  nextProvider === "other" ? fields.customBankName : "",
              });
            }}
            className="krum-input py-2 font-semibold flex-1 min-w-0"
          >
            <option value="">{t("payment_bank_placeholder")}</option>
            <optgroup label={t("payment_group_banks")}>
              {BANK_PROVIDERS.map((key) => (
                <option key={key} value={key}>
                  {getPaymentProviderMeta(key)?.label ?? key.toUpperCase()}
                </option>
              ))}
            </optgroup>
            <optgroup label={t("payment_group_ewallets")}>
              {EWALLET_PROVIDERS.map((key) => (
                <option key={key} value={key}>
                  {getPaymentProviderMeta(key)?.label ?? key.toUpperCase()}
                </option>
              ))}
            </optgroup>
            <option value="other">{t("payment_bank_other")}</option>
          </select>
        </div>
      </div>

      {/* Conditional Custom Bank / Method Name */}
      {fields.provider === "other" && (
        <div className="flex flex-col gap-1">
          <label
            htmlFor={customBankId}
            className="text-[11px] font-semibold"
            style={{ color: "var(--krum-muted)" }}
          >
            {t("payment_custom_bank_label")}
          </label>
          <input
            id={customBankId}
            name="payment-custom-bank"
            type="text"
            value={fields.customBankName}
            onChange={(e) => updateFields({ customBankName: e.target.value })}
            placeholder={t("payment_custom_bank_placeholder")}
            autoComplete="off"
            enterKeyHint="next"
            className="krum-input py-2 text-xs"
          />
        </div>
      )}

      {/* Account Number / Phone Number (or free QRIS note) */}
      <div className="flex flex-col gap-1">
        <label
          htmlFor={accountId}
          className="text-[11px] font-semibold"
          style={{ color: "var(--krum-muted)" }}
        >
          {isQris ? t("payment_qris_label") : t("payment_account_label")}
        </label>
        <input
          id={accountId}
          name="payment-account"
          type="text"
          inputMode={isQris ? "text" : "numeric"}
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          value={displayedAccount}
          onChange={(e) => {
            const raw = e.target.value;
            updateFields({
              accountNumber: isQris
                ? raw
                : raw.replace(/\D/g, "").slice(0, 24),
            });
          }}
          placeholder={
            isQris ? t("payment_qris_placeholder") : t("payment_account_placeholder")
          }
          className={`krum-input py-2 text-xs ${isQris ? "" : "krum-mono font-semibold"}`}
        />
      </div>

      {/* Account Holder Name */}
      <div className="flex flex-col gap-1">
        <label
          htmlFor={holderId}
          className="text-[11px] font-semibold"
          style={{ color: "var(--krum-muted)" }}
        >
          {t("payment_holder_label")}
        </label>
        <input
          id={holderId}
          name="payment-holder"
          type="text"
          autoComplete="name"
          enterKeyHint="done"
          value={fields.accountHolder}
          onChange={(e) => updateFields({ accountHolder: e.target.value })}
          placeholder={
            payerName
              ? `mis. ${payerName}`
              : t("payment_holder_placeholder")
          }
          className="krum-input py-2 text-xs"
        />
      </div>

      {/* Live Auto-Formatted Preview */}
      {composed ? (
        <div
          className="px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs"
          style={{
            background: "var(--krum-surface)",
            border: "1px solid var(--krum-border)",
          }}
        >
          <div className="min-w-0 flex-1">
            <span
              className="block text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: "var(--krum-muted)" }}
            >
              {t("payment_preview_label")}
            </span>
            <span
              className="krum-mono font-bold block truncate mt-0.5"
              style={{ color: "var(--krum-ink)" }}
            >
              {composed}
            </span>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="krum-btn-secondary px-2 py-1 text-[11px] inline-flex items-center gap-1 shrink-0"
            aria-label={t("payment_clear_btn")}
          >
            <X className="size-3" />
            <span>{t("payment_clear_btn")}</span>
          </button>
        </div>
      ) : hasAnyValue ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleClear}
            className="text-[11px] font-semibold bg-transparent border-0 cursor-pointer underline"
            style={{ color: "var(--krum-muted)" }}
          >
            {t("payment_clear_btn")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
