import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  BillSession,
  CustomBadgeKey,
  FriendGroupPreset,
  SplitCalculation,
} from "@/types/bill";
import {
  CERAMIC_COLORS,
  CUSTOM_BADGE_PRESETS,
  EMOJI_PRESETS,
} from "@/lib/format";
import PaymentInfoEditor from "@/components/PaymentInfoEditor";
import ParticipantRow from "@/components/ParticipantRow";
import FriendGroupPresets from "@/components/FriendGroupPresets";

interface CrewTabProps {
  bill: BillSession;
  split: SplitCalculation;
  friendPresets: FriendGroupPreset[];
  isExpandedLayout?: boolean;
  focusSignal?: number;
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
  onGoToItems?: () => void;
  onGoToCanvas?: () => void;
}

export default function CrewTab({
  bill,
  split,
  friendPresets,
  isExpandedLayout = false,
  focusSignal = 0,
  onAddParticipant,
  onUpdateParticipant,
  onDeleteParticipant,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
  onSetPayerId,
  onSetPaymentNote,
  onGoToItems,
  onGoToCanvas,
}: CrewTabProps) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState<string>(EMOJI_PRESETS[3]);
  const [color, setColor] = useState<string>(
    CERAMIC_COLORS[bill.participants.length % CERAMIC_COLORS.length]
  );
  const [customTitle, setCustomTitle] = useState<CustomBadgeKey | "">("");
  const [showCustomize, setShowCustomize] = useState(false);
  const [showPaymentEditor, setShowPaymentEditor] = useState(
    () => bill.paymentNote.trim().length > 0
  );
  const [paymentEditorKey, setPaymentEditorKey] = useState(0);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusSignal > 0) {
      nameInputRef.current?.focus();
    }
  }, [focusSignal]);

  const isPaymentOpen = showPaymentEditor || bill.paymentNote.trim().length > 0;

  const handleApplyPreset = (presetId: string) => {
    onApplyPreset(presetId);
    setPaymentEditorKey((prev) => prev + 1);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddParticipant(name, emoji, color, customTitle || undefined);
    setName("");
    setCustomTitle("");
    const nextIdx = (bill.participants.length + 1) % CERAMIC_COLORS.length;
    setColor(CERAMIC_COLORS[nextIdx]);
    setEmoji(EMOJI_PRESETS[(bill.participants.length + 4) % EMOJI_PRESETS.length]);
    nameInputRef.current?.focus();
  };

  const savedPresetsBlock = (
    <FriendGroupPresets
      presets={friendPresets}
      hasCurrentCrew={bill.participants.length > 0}
      onSavePreset={onSavePreset}
      onApplyPreset={handleApplyPreset}
      onDeletePreset={onDeletePreset}
    />
  );

  const addFriendBlock = (
    <form
      onSubmit={handleAdd}
      className="p-3.5 flex flex-col gap-2.5"
      style={{
        background: "var(--krum-surface)",
        border: "1px solid var(--krum-border)",
        borderRadius: "var(--krum-radius-md)",
      }}
    >
      <h3 className="text-xs font-bold" style={{ color: "var(--krum-ink)" }}>
        {t("add_friend_title")}
      </h3>

      <div className="flex gap-2 items-center">
        <button
          type="button"
          onClick={() => setShowCustomize((prev) => !prev)}
          aria-expanded={showCustomize}
          aria-label={t("crew_customize_toggle")}
          title={t("crew_customize_toggle")}
          className="w-[var(--krum-control-h)] h-[var(--krum-control-h)] rounded-full inline-flex items-center justify-center text-lg cursor-pointer shrink-0 transition-transform active:scale-95"
          style={{
            background: `color-mix(in srgb, ${color} 14%, #FFFFFF)`,
            border: `2px solid ${color}`,
          }}
        >
          {emoji}
        </button>
        <input
          ref={nameInputRef}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("friend_name_placeholder")}
          aria-label={t("friend_name_aria")}
          className="krum-input flex-1 min-w-0"
        />
        <button
          type="submit"
          className="krum-btn-primary h-[var(--krum-control-h)] px-4 text-xs inline-flex items-center gap-1 shrink-0"
        >
          <Plus className="size-4" />
          <span>{t("add_btn")}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => setShowCustomize((prev) => !prev)}
        aria-expanded={showCustomize}
        className="self-start inline-flex items-center gap-1 bg-transparent border-0 p-0 text-xs font-semibold cursor-pointer"
        style={{ color: "var(--krum-muted)" }}
      >
        <span>
          {showCustomize ? t("crew_customize_hide") : t("crew_customize_toggle")}
        </span>
        <ChevronDown
          className={`size-3.5 transition-transform ${showCustomize ? "rotate-180" : ""}`}
        />
      </button>

      {showCustomize && (
        <div
          className="flex flex-col gap-3 pt-2.5"
          style={{ borderTop: "1px solid var(--krum-border)" }}
        >
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium" style={{ color: "var(--krum-muted)" }}>
              {t("choose_title")}
            </span>
            <select
              className="krum-input font-medium"
              aria-label={t("choose_title")}
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value as CustomBadgeKey | "")}
            >
              <option value="">{t("title_auto")}</option>
              {CUSTOM_BADGE_PRESETS.map((preset) => (
                <option key={preset.key} value={preset.key}>
                  {preset.icon} {t(preset.labelKey)}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium" style={{ color: "var(--krum-muted)" }}>
              {t("choose_emoji")}
            </span>
            <div className="max-h-[116px] overflow-y-auto krum-scroll pr-1 flex flex-wrap gap-1">
              {EMOJI_PRESETS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmoji(em)}
                  aria-pressed={emoji === em}
                  className="w-8 h-8 rounded-full text-sm inline-flex items-center justify-center cursor-pointer border transition-colors"
                  style={{
                    background:
                      emoji === em ? "var(--krum-accent-soft)" : "transparent",
                    borderColor:
                      emoji === em ? "var(--krum-accent)" : "var(--krum-border)",
                  }}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium" style={{ color: "var(--krum-muted)" }}>
              {t("choose_color")}
            </span>
            <div className="flex flex-wrap gap-2">
              {CERAMIC_COLORS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setColor(col)}
                  aria-label={`Color ${col}`}
                  aria-pressed={color === col}
                  className="w-6 h-6 rounded-full cursor-pointer border-2"
                  style={{
                    backgroundColor: col,
                    borderColor: color === col ? "var(--krum-ink)" : "transparent",
                    outline: color === col ? "2px solid #FFFFFF" : "none",
                    outlineOffset: "-3px",
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </form>
  );

  const listBlock = (
    <div className="flex flex-col gap-2">
      <h3 className="text-xs font-bold px-0.5" style={{ color: "var(--krum-muted)" }}>
        {t("crew_list_title")} ({bill.participants.length})
      </h3>

      {bill.participants.length === 0 ? (
        <div
          className="p-5 text-center text-xs"
          style={{
            color: "var(--krum-muted)",
            border: "1px dashed var(--krum-border-strong)",
            borderRadius: "var(--krum-radius-md)",
          }}
        >
          {t("no_crew_desc")}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {bill.participants.map((p) => (
            <ParticipantRow
              key={p.id}
              participant={p}
              total={split.individualTotals[p.id] ?? 0}
              badge={split.badges[p.id]}
              isPayer={split.payer?.id === p.id}
              onUpdate={(n, em, col, badgeKey) =>
                onUpdateParticipant(p.id, n, em, col, badgeKey)
              }
              onDelete={() => onDeleteParticipant(p.id)}
            />
          ))}
        </div>
      )}
    </div>
  );

  const nextStepStrip =
    bill.participants.length > 0 && bill.items.length === 0 && onGoToItems ? (
      <div className="krum-next-step-strip">
        <span className="text-xs font-semibold" style={{ color: "var(--krum-ink)" }}>
          {t("crew_next_items_hint", { count: bill.participants.length })}
        </span>
        <button
          type="button"
          onClick={onGoToItems}
          className="krum-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
        >
          <span>{t("next_step_add_items_cta")}</span>
          <ArrowRight className="size-3.5" />
        </button>
      </div>
    ) : bill.participants.length > 0 &&
      bill.items.length > 0 &&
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

  const payerBlock = (
    <div
      className="p-3.5 flex flex-col gap-3"
      style={{
        background: "var(--krum-surface-subtle)",
        border: "1px solid var(--krum-border)",
        borderRadius: "var(--krum-radius-md)",
      }}
    >
      <h3 className="text-xs font-bold" style={{ color: "var(--krum-ink)" }}>
        {t("payer_title")}
      </h3>

      {bill.participants.length === 0 ? (
        <p className="text-xs leading-relaxed" style={{ color: "var(--krum-muted)" }}>
          {t("crew_payer_empty_hint")}
        </p>
      ) : (
        <>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium" style={{ color: "var(--krum-muted)" }}>
              {t("payer_label")}
            </span>
            <select
              className="krum-input font-semibold"
              value={bill.payerId ?? split.payer?.id ?? ""}
              onChange={(e) => onSetPayerId(e.target.value || null)}
            >
              {bill.participants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.emoji} {p.name}
                </option>
              ))}
            </select>
          </label>

          <div
            className="pt-2.5 flex flex-col gap-2.5"
            style={{ borderTop: "1px solid var(--krum-border)" }}
          >
            <button
              type="button"
              onClick={() => setShowPaymentEditor((prev) => !prev)}
              aria-expanded={isPaymentOpen}
              className="w-full flex items-center justify-between gap-2 bg-transparent border-0 p-0 text-left text-xs font-semibold cursor-pointer"
              style={{ color: isPaymentOpen ? "var(--krum-ink)" : "var(--krum-muted)" }}
            >
              <span>
                {isPaymentOpen
                  ? t("crew_payment_edit")
                  : t("crew_payment_toggle")}
              </span>
              <ChevronDown
                className={`size-4 shrink-0 transition-transform ${isPaymentOpen ? "rotate-180" : ""}`}
                style={{ color: "var(--krum-muted)" }}
              />
            </button>

            {isPaymentOpen && (
              <PaymentInfoEditor
                key={`${bill.id}-${paymentEditorKey}`}
                initialNote={bill.paymentNote}
                payerName={split.payer?.name ?? ""}
                onChange={onSetPaymentNote}
              />
            )}
          </div>
        </>
      )}
    </div>
  );

  if (isExpandedLayout) {
    return (
      <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-5 items-start">
        <div className="flex flex-col gap-4">
          {listBlock}
          {nextStepStrip}
        </div>
        <div className="flex flex-col gap-3">
          {friendPresets.length > 0 && savedPresetsBlock}
          {addFriendBlock}
          {payerBlock}
          {friendPresets.length === 0 &&
            bill.participants.length >= 2 &&
            savedPresetsBlock}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 flex flex-col gap-4">
      {friendPresets.length > 0 && savedPresetsBlock}
      {addFriendBlock}
      {listBlock}
      {nextStepStrip}
      {payerBlock}
      {friendPresets.length === 0 &&
        bill.participants.length >= 2 &&
        savedPresetsBlock}
    </div>
  );
}
