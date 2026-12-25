import React, { useState } from "react";
import { Plus, Trash2, Pencil, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BillSession, Participant, SplitCalculation } from "@/types/bill";
import { CERAMIC_COLORS, EMOJI_PRESETS, formatRupiah } from "@/lib/format";

interface CrewTabProps {
  bill: BillSession;
  split: SplitCalculation;
  onAddParticipant: (name: string, emoji: string, color: string) => void;
  onUpdateParticipant: (
    id: string,
    name: string,
    emoji: string,
    color: string
  ) => void;
  onDeleteParticipant: (id: string) => void;
  onSetPayerId: (id: string | null) => void;
  onSetPaymentNote: (note: string) => void;
}

const BADGE_CLASS: Record<string, string> = {
  sultan: "krum-badge-sultan",
  hemat: "krum-badge-hemat",
  beban: "krum-badge-beban",
  balance: "krum-badge-balance",
};

export default function CrewTab({
  bill,
  split,
  onAddParticipant,
  onUpdateParticipant,
  onDeleteParticipant,
  onSetPayerId,
  onSetPaymentNote,
}: CrewTabProps) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState<string>(EMOJI_PRESETS[3]);
  const [color, setColor] = useState<string>(
    CERAMIC_COLORS[bill.participants.length % CERAMIC_COLORS.length]
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmoji, setEditEmoji] = useState("");
  const [editColor, setEditColor] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddParticipant(name, emoji, color);
    setName("");
    const nextIdx = (bill.participants.length + 1) % CERAMIC_COLORS.length;
    setColor(CERAMIC_COLORS[nextIdx]);
    setEmoji(EMOJI_PRESETS[(bill.participants.length + 4) % EMOJI_PRESETS.length]);
  };

  const startEdit = (p: Participant) => {
    setEditingId(p.id);
    setEditName(p.name);
    setEditEmoji(p.emoji);
    setEditColor(p.color);
  };

  const commitEdit = () => {
    if (!editingId) return;
    onUpdateParticipant(editingId, editName, editEmoji, editColor);
    setEditingId(null);
  };

  return (
    <div className="p-4 flex flex-col gap-4">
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

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium" style={{ color: "var(--krum-muted)" }}>
            {t("choose_emoji")}
          </span>
          <div className="flex flex-wrap gap-1">
            {EMOJI_PRESETS.slice(0, 14).map((em) => (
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

      {/* Crew List */}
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
            {bill.participants.map((p) => {
              const total = split.individualTotals[p.id] ?? 0;
              const badge = split.badges[p.id];
              const isPayer = split.payer?.id === p.id;
              const isEditing = editingId === p.id;

              if (isEditing) {
                return (
                  <div key={p.id} className="krum-item-card flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        aria-label={t("friend_name_aria")}
                        className="krum-input py-1.5 flex-1 min-w-0"
                      />
                      <button
                        type="button"
                        onClick={commitEdit}
                        className="krum-btn-primary w-8 h-8 inline-flex items-center justify-center shrink-0"
                        aria-label={t("save_btn")}
                      >
                        <Check className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="krum-btn-secondary w-8 h-8 inline-flex items-center justify-center shrink-0"
                        aria-label={t("cancel_btn")}
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {EMOJI_PRESETS.slice(0, 12).map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setEditEmoji(em)}
                          className="w-7 h-7 rounded-full text-xs inline-flex items-center justify-center cursor-pointer border"
                          style={{
                            background:
                              editEmoji === em
                                ? "var(--krum-accent-soft)"
                                : "transparent",
                            borderColor:
                              editEmoji === em
                                ? "var(--krum-accent)"
                                : "var(--krum-border)",
                          }}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {CERAMIC_COLORS.map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setEditColor(col)}
                          aria-label={`Color ${col}`}
                          className="w-5 h-5 rounded-full cursor-pointer border-2"
                          style={{
                            backgroundColor: col,
                            borderColor:
                              editColor === col ? "var(--krum-ink)" : "transparent",
                          }}
                        />
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={p.id}
                  className="krum-item-card flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-10 h-10 rounded-full inline-flex items-center justify-center text-lg shrink-0"
                      style={{
                        background: `color-mix(in srgb, ${p.color} 14%, #FFFFFF)`,
                        border: `2px solid ${p.color}`,
                      }}
                    >
                      {p.emoji}
                    </span>
                    <div className="min-w-0 flex flex-col items-start gap-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-sm truncate">{p.name}</span>
                        {isPayer && (
                          <span
                            className="text-xs font-semibold px-2 py-0.5 rounded-full"
                            style={{
                              background: "var(--krum-success-bg)",
                              color: "var(--krum-success-fg)",
                            }}
                          >
                            {t("payer_chip")}
                          </span>
                        )}
                      </div>
                      {badge && (
                        <span className={`krum-badge ${BADGE_CLASS[badge.key]}`}>
                          {badge.icon} {t(badge.labelKey)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="krum-mono font-bold text-sm">
                      {formatRupiah(total)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="bg-transparent border-0 p-1 rounded-full cursor-pointer opacity-60 hover:opacity-100"
                        style={{ color: "var(--krum-muted)" }}
                        aria-label={t("edit_friend_aria")}
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteParticipant(p.id)}
                        className="bg-transparent border-0 p-1 rounded-full cursor-pointer opacity-60 hover:opacity-100"
                        style={{ color: "var(--krum-muted)" }}
                        aria-label={t("delete_friend_aria")}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
