import React, { useState } from "react";
import { Bookmark, Plus, Trash2, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { FriendGroupPreset } from "@/types/bill";

interface FriendGroupPresetsProps {
  presets: FriendGroupPreset[];
  hasCurrentCrew: boolean;
  onSavePreset: (name: string) => void;
  onApplyPreset: (presetId: string) => void;
  onDeletePreset: (presetId: string) => void;
}

export default function FriendGroupPresets({
  presets,
  hasCurrentCrew,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
}: FriendGroupPresetsProps) {
  const { t } = useTranslation();
  const [showSaveForm, setShowSaveForm] = useState(presets.length === 0);
  const [presetName, setPresetName] = useState("");

  const isFormOpen = presets.length === 0 || showSaveForm;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = presetName.trim();
    if (!clean || !hasCurrentCrew) return;
    onSavePreset(clean);
    setPresetName("");
    setShowSaveForm(false);
  };

  return (
    <div
      className="p-3.5 flex flex-col gap-2.5"
      style={{
        background: "var(--krum-surface)",
        border: "1px solid var(--krum-border)",
        borderRadius: "var(--krum-radius-md)",
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Bookmark className="size-3.5 shrink-0" style={{ color: "var(--krum-accent)" }} />
          <h3 className="text-xs font-bold truncate" style={{ color: "var(--krum-ink)" }}>
            {t("presets_title")}
          </h3>
          {presets.length > 0 && (
            <span
              className="text-[11px] font-bold px-1.5 py-0.5 rounded-full leading-none"
              style={{
                background: "var(--krum-surface-subtle)",
                color: "var(--krum-muted)",
              }}
            >
              {presets.length}
            </span>
          )}
        </div>

        {presets.length > 0 && (
          <button
            type="button"
            onClick={() => setShowSaveForm((prev) => !prev)}
            className="krum-chip inline-flex items-center gap-1 shrink-0"
            style={
              isFormOpen
                ? {
                    borderColor: "var(--krum-accent)",
                    color: "var(--krum-accent)",
                    background: "var(--krum-accent-soft)",
                  }
                : undefined
            }
          >
            <Plus className="size-3" />
            <span>{t("presets_save_toggle")}</span>
          </button>
        )}
      </div>

      {presets.length === 0 && (
        <p className="text-xs leading-relaxed" style={{ color: "var(--krum-muted)" }}>
          {t("presets_empty")}
        </p>
      )}

      {presets.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {presets.map((preset) => (
            <div
              key={preset.id}
              className="flex items-center gap-2 p-2 rounded-xl transition-colors"
              style={{
                background: "var(--krum-surface-subtle)",
                border: "1px solid var(--krum-border)",
              }}
            >
              <button
                type="button"
                onClick={() => onApplyPreset(preset.id)}
                className="flex-1 min-w-0 flex items-center gap-2.5 bg-transparent border-0 p-0 text-left cursor-pointer"
              >
                <span className="flex items-center shrink-0">
                  {preset.members.slice(0, 4).map((m, idx) => (
                    <span
                      key={`${preset.id}-${m.name}-${idx}`}
                      className="w-6 h-6 rounded-full inline-flex items-center justify-center text-xs"
                      style={{
                        background: "#FFFFFF",
                        border: `1.5px solid ${m.color}`,
                        marginLeft: idx === 0 ? 0 : -6,
                      }}
                    >
                      {m.emoji}
                    </span>
                  ))}
                  {preset.members.length > 4 && (
                    <span
                      className="w-6 h-6 rounded-full inline-flex items-center justify-center text-[10px] font-bold"
                      style={{
                        background: "var(--krum-surface)",
                        border: "1px solid var(--krum-border-strong)",
                        color: "var(--krum-muted)",
                        marginLeft: -6,
                      }}
                    >
                      +{preset.members.length - 4}
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1 flex flex-col">
                  <span className="text-xs font-bold truncate" style={{ color: "var(--krum-ink)" }}>
                    {preset.name}
                  </span>
                  <span className="text-[11px] truncate" style={{ color: "var(--krum-muted)" }}>
                    {preset.members.map((m) => m.name).join(", ")}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => onDeletePreset(preset.id)}
                aria-label={`${t("presets_delete_aria")}: ${preset.name}`}
                title={t("presets_delete_aria")}
                className="w-7 h-7 rounded-full bg-transparent border-0 inline-flex items-center justify-center cursor-pointer opacity-60 hover:opacity-100 hover:bg-black/5 shrink-0"
                style={{ color: "var(--krum-muted)" }}
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {isFormOpen && (
        <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-0.5">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder={t("presets_name_placeholder")}
            aria-label={t("presets_name_placeholder")}
            className="krum-input flex-1 min-w-0"
          />
          <button
            type="submit"
            disabled={!hasCurrentCrew || !presetName.trim()}
            className="krum-btn-primary h-[var(--krum-control-h)] px-3.5 text-xs inline-flex items-center gap-1 shrink-0"
          >
            <Check className="size-3.5" />
            <span>{t("presets_save_btn")}</span>
          </button>
        </form>
      )}
    </div>
  );
}
