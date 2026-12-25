import React, { useState } from "react";
import { Plus } from "lucide-react";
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
import {
  QUICK_BANK_CHIPS,
  applyBankPrefix,
  detectPaymentProvider,
} from "@/lib/paymentInfo";
import ParticipantRow from "@/components/ParticipantRow";
import FriendGroupPresets from "@/components/FriendGroupPresets";

interface CrewTabProps {
  bill: BillSession;
  split: SplitCalculation;
  friendPresets: FriendGroupPreset[];
  isExpandedLayout?: boolean;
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
}

export default function CrewTab({
  bill,
  split,
  friendPresets,
  isExpandedLayout = false,
  onAddParticipant,
  onUpdateParticipant,
  onDeleteParticipant,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
  onSetPayerId,
  onSetPaymentNote,
}: CrewTabProps) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState<string>(EMOJI_PRESETS[3]);
  const [color, setColor] = useState<string>(
    CERAMIC_COLORS[bill.participants.length % CERAMIC_COLORS.length]
  );
  const [customTitle, setCustomTitle] = useState<CustomBadgeKey | "">("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddParticipant(name, emoji, color, customTitle || undefined);
    setName("");
    setCustomTitle("");
    const nextIdx = (bill.participants.length + 1) % CERAMIC_COLORS.length;
    setColor(CERAMIC_COLORS[nextIdx]);
    setEmoji(EMOJI_PRESETS[(bill.participants.length + 4) % EMOJI_PRESETS.length]);
  };

  const formsBlock = (
    <div className="flex flex-col gap-3">
      {/* Squad Presets */}
      <FriendGroupPresets
        presets={friendPresets}
        hasCurrentCrew={bill.participants.length > 0}
        onSavePreset={onSavePreset}
        onApplyPreset={onApplyPreset}
        onDeletePreset={onDeletePreset}
      />

      {/* Who Paid / Yang Nalangin */}
      <div
        className="p-3.5 flex flex-col gap-2.5"
        style={{
          background: "var(--krum-surface-subtle)",
          border: "1px solid var(--krum-border)",
          borderRadius: "var(--krum-radius-md)",
        }}
      >
        <h3 className="text-xs font-bold" style={{ color: "var(--krum-ink)" }}>
          {t("payer_title")}
        </h3>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium" style={{ color: "var(--krum-muted)" }}>
            {t("payer_label")}
          </span>
          <select
            className="krum-input py-2 font-semibold"
            value={bill.payerId ?? split.payer?.id ?? ""}
            onChange={(e) => onSetPayerId(e.target.value || null)}
            disabled={bill.participants.length === 0}
          >
            {bill.participants.map((p) => (
              <option key={p.id} value={p.id}>
                {p.emoji} {p.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium" style={{ color: "var(--krum-muted)" }}>
            {t("payment_note_label")}
          </span>
          <input
            type="text"
            value={bill.paymentNote}
            onChange={(e) => onSetPaymentNote(e.target.value)}
            placeholder={t("payment_note_placeholder")}
            className="krum-input krum-mono py-2 text-xs"
          />
        </label>

        {(() => {
          const activeProvider = detectPaymentProvider(bill.paymentNote)?.key ?? null;
          return (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("payment_note_label")}>
              {QUICK_BANK_CHIPS.map((chip) => {
                const isActive = activeProvider === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSetPaymentNote(applyBankPrefix(bill.paymentNote, chip.label))}
                    className="krum-chip text-[11px] font-semibold px-2.5 py-1 cursor-pointer transition-colors"
                    style={
                      isActive
                        ? {
                            background: "var(--krum-accent-soft)",
                            borderColor: "var(--krum-accent)",
                            color: "var(--krum-accent-strong)",
                          }
                        : undefined
                    }
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* Add Friend Form */}
      <form
        onSubmit={handleAdd}
        className="p-3.5 flex flex-col gap-3"
        style={{
          background: "var(--krum-surface)",
          border: "1px solid var(--krum-border)",
          borderRadius: "var(--krum-radius-md)",
        }}
      >
        <h3 className="text-xs font-bold">{t("add_friend_title")}</h3>

        <div className="flex gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("friend_name_placeholder")}
            aria-label={t("friend_name_aria")}
            className="krum-input py-2 flex-1 min-w-0"
          />
          <button
            type="submit"
            className="krum-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1 shrink-0"
          >
            <Plus className="size-4" />
            <span>{t("add_btn")}</span>
          </button>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium" style={{ color: "var(--krum-muted)" }}>
            {t("choose_title")}
          </span>
          <select
            className="krum-input py-1.5 text-xs font-medium"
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
      </form>
    </div>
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

  if (isExpandedLayout) {
    return (
      <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-5 items-start">
        {listBlock}
        {formsBlock}
      </div>
    );
  }

  return (
    <div className="p-4 flex flex-col gap-4">
      {formsBlock}
      {listBlock}
    </div>
  );
}
