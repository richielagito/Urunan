import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  BillSession,
  GamifiedBadge,
  Participant,
  ParticipantExtraCharges,
} from "@/types/bill";
import { formatRupiah } from "@/lib/format";
import { getParticipantItems } from "@/lib/splitMath";

interface ParticipantBreakdownRowProps {
  bill: BillSession;
  participant: Participant;
  total: number;
  pct: number;
  badge: GamifiedBadge | null | undefined;
  extras: ParticipantExtraCharges | null | undefined;
  expandable: boolean;
  defaultExpanded: boolean;
  isExpanded: boolean;
  onToggleExpand: (id: string) => void;
}

const BADGE_CLASS_MAP: Record<string, string> = {
  sultan: "krum-badge-sultan",
  hemat: "krum-badge-hemat",
  beban: "krum-badge-beban",
  balance: "krum-badge-balance",
};

export default function ParticipantBreakdownRow({
  bill,
  participant,
  total,
  pct,
  badge,
  extras,
  expandable,
  defaultExpanded,
  isExpanded,
  onToggleExpand,
}: ParticipantBreakdownRowProps) {
  const { t } = useTranslation();
  const items = isExpanded ? getParticipantItems(bill, participant.id) : [];
  const hasExtras = Boolean(
    extras &&
      (extras.tax > 0 ||
        extras.serviceCharge > 0 ||
        extras.otherFees > 0 ||
        extras.discount > 0)
  );

  const labelContent = (
    <span className="flex items-center gap-1.5 min-w-0 text-xs font-semibold flex-wrap">
      <span>{participant.emoji}</span>
      <span className="truncate">{participant.name}</span>
      {badge && (
        <span className={`krum-badge ${BADGE_CLASS_MAP[badge.key]}`}>
          {badge.icon} {t(badge.labelKey)}
        </span>
      )}
    </span>
  );

  return (
    <div className="flex flex-col">
      {expandable && !defaultExpanded ? (
        <button
          type="button"
          onClick={() => onToggleExpand(participant.id)}
          aria-expanded={isExpanded}
          className="w-full flex items-center justify-between gap-2 bg-transparent border-0 p-0 cursor-pointer text-left"
        >
          {labelContent}
          <span className="krum-mono text-xs font-bold shrink-0 inline-flex items-center gap-1">
            {formatRupiah(total)}
            <ChevronDown
              className={`size-3.5 transition-transform ${
                isExpanded ? "rotate-180" : ""
              }`}
              style={{ color: "var(--krum-muted)" }}
            />
          </span>
        </button>
      ) : (
        <div className="flex items-center justify-between gap-2">
          {labelContent}
          <span className="krum-mono text-xs font-bold shrink-0">
            {formatRupiah(total)}
          </span>
        </div>
      )}

      <div
        className="w-full h-2 rounded-full overflow-hidden mt-1.5"
        style={{ background: "var(--krum-surface-subtle)" }}
      >
        <div
          className="h-full rounded-full transition-[width] duration-300"
          style={{
            width: `${Math.round(pct)}%`,
            backgroundColor: participant.color,
            opacity: 0.88,
          }}
        />
      </div>

      {isExpanded && (
        <div
          className="mt-2 mb-1 pl-3 flex flex-col gap-1 text-xs"
          style={{
            borderLeft: `2px solid ${participant.color}`,
            color: "var(--krum-muted)",
          }}
        >
          {items.length === 0 ? (
            <span>{t("no_assigned_items")}</span>
          ) : (
            <>
              {items.map(({ item, splitCost, splitCount }) => (
                <div key={item.id} className="flex justify-between gap-2">
                  <span className="truncate">
                    {item.name}
                    {splitCount > 1 ? ` (1/${splitCount})` : ""}
                  </span>
                  <span className="krum-mono shrink-0">
                    {formatRupiah(splitCost)}
                  </span>
                </div>
              ))}
              {hasExtras && extras && (
                <>
                  {extras.tax > 0 && (
                    <div className="flex justify-between gap-2">
                      <span>{t("tax_short")}</span>
                      <span className="krum-mono">{formatRupiah(extras.tax)}</span>
                    </div>
                  )}
                  {extras.serviceCharge > 0 && (
                    <div className="flex justify-between gap-2">
                      <span>{t("service_short")}</span>
                      <span className="krum-mono">
                        {formatRupiah(extras.serviceCharge)}
                      </span>
                    </div>
                  )}
                  {extras.otherFees > 0 && (
                    <div className="flex justify-between gap-2">
                      <span>{t("other_short")}</span>
                      <span className="krum-mono">
                        {formatRupiah(extras.otherFees)}
                      </span>
                    </div>
                  )}
                  {extras.discount > 0 && (
                    <div
                      className="flex justify-between gap-2"
                      style={{ color: "var(--krum-success-fg)" }}
                    >
                      <span>{t("discount_short")}</span>
                      <span className="krum-mono">
                        -{formatRupiah(extras.discount)}
                      </span>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
