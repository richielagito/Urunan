import { useState } from "react";
import { Pencil, Trash2, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { GamifiedBadge, Participant } from "@/types/bill";
import { CERAMIC_COLORS, EMOJI_PRESETS, formatRupiah } from "@/lib/format";

interface ParticipantRowProps {
  participant: Participant;
  total: number;
  badge: GamifiedBadge | null;
  isPayer: boolean;
  onUpdate: (name: string, emoji: string, color: string) => void;
  onDelete: () => void;
}

const BADGE_CLASS: Record<string, string> = {
  sultan: "krum-badge-sultan",
  hemat: "krum-badge-hemat",
  beban: "krum-badge-beban",
  balance: "krum-badge-balance",
};

export default function ParticipantRow({
  participant,
  total,
  badge,
  isPayer,
  onUpdate,
  onDelete,
}: ParticipantRowProps) {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(participant.name);
  const [editEmoji, setEditEmoji] = useState(participant.emoji);
  const [editColor, setEditColor] = useState(participant.color);

  const handleStartEdit = () => {
    setEditName(participant.name);
    setEditEmoji(participant.emoji);
    setEditColor(participant.color);
    setIsEditing(true);
  };

  const handleSave = () => {
    onUpdate(editName, editEmoji, editColor);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="krum-item-card flex flex-col gap-2">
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
            onClick={handleSave}
            className="krum-btn-primary w-8 h-8 inline-flex items-center justify-center shrink-0"
            aria-label={t("save_btn")}
          >
            <Check className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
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
                  editEmoji === em ? "var(--krum-accent-soft)" : "transparent",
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
                borderColor: editColor === col ? "var(--krum-ink)" : "transparent",
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="krum-item-card flex items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className="w-10 h-10 rounded-full inline-flex items-center justify-center text-lg shrink-0"
          style={{
            background: `color-mix(in srgb, ${participant.color} 14%, #FFFFFF)`,
            border: `2px solid ${participant.color}`,
          }}
        >
          {participant.emoji}
        </span>
        <div className="min-w-0 flex flex-col items-start gap-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold text-sm truncate">{participant.name}</span>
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
        <span className="krum-mono font-bold text-sm">{formatRupiah(total)}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleStartEdit}
            className="bg-transparent border-0 p-1 rounded-full cursor-pointer opacity-60 hover:opacity-100"
            style={{ color: "var(--krum-muted)" }}
            aria-label={t("edit_friend_aria")}
          >
            <Pencil className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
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
}
