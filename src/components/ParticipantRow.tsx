import { useState } from "react";
import { Pencil, Trash2, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { CustomBadgeKey, GamifiedBadge, Participant } from "@/types/bill";
import {
  CERAMIC_COLORS,
  CUSTOM_BADGE_PRESETS,
  EMOJI_PRESETS,
  formatRupiah,
  getBadgeClassName,
} from "@/lib/format";

interface ParticipantRowProps {
  participant: Participant;
  total: number;
  badge: GamifiedBadge | null;
  isPayer: boolean;
  onUpdate: (
    name: string,
    emoji: string,
    color: string,
    customBadgeKey?: CustomBadgeKey
  ) => void;
  onDelete: () => void;
}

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
  const [editTitle, setEditTitle] = useState<CustomBadgeKey | "">(
    participant.customBadgeKey ?? ""
  );

  const handleStartEdit = () => {
    setEditName(participant.name);
    setEditEmoji(participant.emoji);
    setEditColor(participant.color);
    setEditTitle(participant.customBadgeKey ?? "");
    setIsEditing(true);
  };

  const handleSave = () => {
    onUpdate(editName, editEmoji, editColor, editTitle || undefined);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="krum-item-card flex flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            aria-label={t("friend_name_aria")}
            className="krum-input flex-1 min-w-0"
          />
          <button
            type="button"
            onClick={handleSave}
            className="krum-btn-primary w-[var(--krum-control-h)] h-[var(--krum-control-h)] inline-flex items-center justify-center shrink-0"
            aria-label={t("save_btn")}
          >
            <Check className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="krum-btn-secondary w-[var(--krum-control-h)] h-[var(--krum-control-h)] inline-flex items-center justify-center shrink-0"
            aria-label={t("cancel_btn")}
          >
            <X className="size-4" />
          </button>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium" style={{ color: "var(--krum-muted)" }}>
            {t("choose_title")}
          </span>
          <select
            className="krum-input font-medium"
            aria-label={t("choose_title")}
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value as CustomBadgeKey | "")}
          >
            <option value="">{t("title_auto")}</option>
            {CUSTOM_BADGE_PRESETS.map((preset) => (
              <option key={preset.key} value={preset.key}>
                {preset.icon} {t(preset.labelKey)}
              </option>
            ))}
          </select>
        </label>

        <div className="max-h-[116px] overflow-y-auto krum-scroll pr-1 flex flex-wrap gap-1">
          {EMOJI_PRESETS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => setEditEmoji(em)}
              aria-pressed={editEmoji === em}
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
              aria-pressed={editColor === col}
              className="w-5 h-5 rounded-full cursor-pointer border-2"
              style={{
                backgroundColor: col,
                borderColor: editColor === col ? "var(--krum-ink)" : "transparent",
                outline: editColor === col ? "2px solid #FFFFFF" : "none",
                outlineOffset: "-3px",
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
            <span className={`krum-badge ${getBadgeClassName(badge.key)}`}>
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
