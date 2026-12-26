import { useMemo, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { calculateSplit } from "@/lib/splitMath";
import { formatRupiah, getBadgeClassName, inferItemEmoji } from "@/lib/format";
import type { Tether } from "@/types/bill";
import { KrumWordmark } from "@/components/KrumLogo";
import PaymentInfoCard from "@/components/PaymentInfoCard";
import { DEMO_SCENARIOS, type DemoScenario } from "@/components/landing/demoScenarios";

function toggleParticipantInTethers(
  tethers: Tether[],
  itemId: string,
  participantId: string
): Tether[] {
  const existing = tethers.find((t) => t.itemId === itemId);
  if (!existing) {
    return [...tethers, { itemId, participantIds: [participantId] }];
  }
  const has = existing.participantIds.includes(participantId);
  const nextIds = has
    ? existing.participantIds.filter((id) => id !== participantId)
    : [...existing.participantIds, participantId];
  return tethers.map((t) =>
    t.itemId === itemId ? { ...t, participantIds: nextIds } : t
  );
}

function toggleAllForItem(
  tethers: Tether[],
  itemId: string,
  allParticipantIds: string[]
): Tether[] {
  const existing = tethers.find((t) => t.itemId === itemId);
  const isAll =
    existing !== undefined &&
    existing.participantIds.length === allParticipantIds.length;
  const nextIds = isAll ? [] : allParticipantIds;
  if (!existing) {
    return [...tethers, { itemId, participantIds: nextIds }];
  }
  return tethers.map((t) =>
    t.itemId === itemId ? { ...t, participantIds: nextIds } : t
  );
}

interface DemoItemCardProps {
  item: DemoScenario["bill"]["items"][number];
  participants: DemoScenario["bill"]["participants"];
  assignedSet: Set<string>;
  onToggleParticipant: (itemId: string, participantId: string) => void;
  onToggleAll: (itemId: string) => void;
}

function DemoItemCard({
  item,
  participants,
  assignedSet,
  onToggleParticipant,
  onToggleAll,
}: DemoItemCardProps) {
  const { t } = useTranslation();
  const isAllAssigned =
    participants.length > 0 && assignedSet.size === participants.length;

  return (
    <div className="krum-item-card flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2">
          <span className="text-base leading-none" aria-hidden="true">
            {inferItemEmoji(item.name)}
          </span>
          <span
            className="text-[13px] font-bold truncate"
            style={{ color: "var(--krum-ink)" }}
          >
            {item.name}
          </span>
          {item.quantity > 1 && (
            <span
              className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full shrink-0"
              style={{
                background: "var(--krum-surface-subtle)",
                color: "var(--krum-muted)",
              }}
            >
              ×{item.quantity}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="krum-mono text-xs font-bold">
            {formatRupiah(item.price * item.quantity)}
          </span>
          <button
            type="button"
            aria-pressed={isAllAssigned}
            onClick={() => onToggleAll(item.id)}
            className="krum-chip min-h-7 px-2"
          >
            {t("demo_split_all")}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {participants.map((p) => {
          const isAssigned = assignedSet.has(p.id);
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={isAssigned}
              onClick={() => onToggleParticipant(item.id, p.id)}
              className="krum-assign-chip min-h-9 text-xs"
              style={
                {
                  "--chip-color": p.color,
                  opacity: isAssigned ? 1 : 0.72,
                } as CSSProperties
              }
            >
              <span aria-hidden="true">{p.emoji}</span>
              <span>{p.name}</span>
            </button>
          );
        })}
        {assignedSet.size === 0 && (
          <span
            className="text-[11px] font-medium ml-1"
            style={{ color: "var(--krum-warn-fg)" }}
          >
            {t("demo_unassigned_hint")}
          </span>
        )}
      </div>
    </div>
  );
}

interface DemoReceiptPaneProps {
  bill: DemoScenario["bill"];
  split: ReturnType<typeof calculateSplit>;
}

function DemoReceiptPane({ bill, split }: DemoReceiptPaneProps) {
  const { t } = useTranslation();

  return (
    <div
      className="p-5 sm:p-6 flex flex-col justify-between gap-4"
      style={{ background: "var(--krum-surface)" }}
    >
      <div className="flex flex-col gap-4">
        <div
          className="text-center pb-3.5"
          style={{ borderBottom: "1px dashed var(--krum-border)" }}
        >
          <p
            className="text-base sm:text-lg font-extrabold tracking-tight"
            style={{ color: "var(--krum-ink)" }}
          >
            {bill.billName}
          </p>
          <p className="krum-mono text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
            {formatRupiah(split.totalReceiptCost)}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {bill.participants.map((p) => {
            const total = split.individualTotals[p.id] ?? 0;
            const pct =
              split.totalReceiptCost > 0
                ? Math.max(0, Math.min(100, (total / split.totalReceiptCost) * 100))
                : 0;
            const badge = split.badges[p.id];

            return (
              <div key={p.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span aria-hidden="true">{p.emoji}</span>
                    <span className="font-bold truncate">{p.name}</span>
                    {badge && (
                      <span
                        className={`krum-badge text-[10px] py-0.5 px-2 shrink-0 ${getBadgeClassName(
                          badge.key
                        )}`}
                      >
                        <span aria-hidden="true">{badge.icon}</span>
                        <span>{t(badge.labelKey)}</span>
                      </span>
                    )}
                  </div>
                  <span className="krum-mono font-bold shrink-0">
                    {formatRupiah(total)}
                  </span>
                </div>

                <div
                  className="h-1.5 w-full rounded-full overflow-hidden"
                  style={{ background: "var(--krum-surface-subtle)" }}
                  aria-hidden="true"
                >
                  <div
                    className="krum-bar-fill"
                    style={{
                      background: p.color,
                      transform: `scaleX(${pct / 100})`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="pt-3 flex flex-col gap-1 text-xs"
          style={{
            borderTop: "1px solid var(--krum-border)",
            color: "var(--krum-muted)",
          }}
        >
          <div className="flex justify-between">
            <span>{t("subtotal_item")}</span>
            <span className="krum-mono">{formatRupiah(split.itemSubtotal)}</span>
          </div>
          {bill.tax > 0 && (
            <div className="flex justify-between">
              <span>{t("tax_short")}</span>
              <span className="krum-mono">{formatRupiah(bill.tax)}</span>
            </div>
          )}
          {bill.serviceCharge > 0 && (
            <div className="flex justify-between">
              <span>{t("service_short")}</span>
              <span className="krum-mono">{formatRupiah(bill.serviceCharge)}</span>
            </div>
          )}
        </div>
      </div>

      <div>
        {split.payer && (
          <PaymentInfoCard payer={split.payer} paymentNote={bill.paymentNote} />
        )}

        <div className="mt-3.5 text-center">
          <Link
            to="/app"
            className="inline-flex items-center gap-1.5 text-xs font-bold no-underline hover:underline"
            style={{ color: "var(--krum-accent)" }}
          >
            <span>{t("demo_continue_cta")}</span>
            <KrumWordmark className="text-xs" style={{ color: "var(--krum-ink)" }} />
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function InteractiveHeroDemo() {
  const { t } = useTranslation();
  const [scenarioId, setScenarioId] = useState<DemoScenario["id"]>("sate");
  const [tethers, setTethers] = useState<Tether[]>(DEMO_SCENARIOS[0].bill.tethers);
  const [hasEdited, setHasEdited] = useState(false);

  const scenario =
    DEMO_SCENARIOS.find((s) => s.id === scenarioId) ?? DEMO_SCENARIOS[0];

  const activeBill = useMemo(
    () => ({ ...scenario.bill, tethers }),
    [scenario.bill, tethers]
  );
  const split = useMemo(() => calculateSplit(activeBill), [activeBill]);

  const tetherSets = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const tr of tethers) {
      map.set(tr.itemId, new Set(tr.participantIds));
    }
    return map;
  }, [tethers]);

  const allParticipantIds = scenario.bill.participants.map((p) => p.id);

  const handleSelectScenario = (next: DemoScenario) => {
    setScenarioId(next.id);
    setTethers(next.bill.tethers);
    setHasEdited(false);
  };

  const handleReset = () => {
    setTethers(scenario.bill.tethers);
    setHasEdited(false);
  };

  const handleToggleParticipant = (itemId: string, participantId: string) => {
    setTethers((prev) => toggleParticipantInTethers(prev, itemId, participantId));
    setHasEdited(true);
  };

  const handleToggleAll = (itemId: string) => {
    setTethers((prev) => toggleAllForItem(prev, itemId, allParticipantIds));
    setHasEdited(true);
  };

  return (
    <div className="krum-landing-stage w-full text-left mt-10 sm:mt-14">
      <div
        className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3"
        style={{
          background: "var(--krum-surface)",
          borderBottom: "1px solid var(--krum-border)",
        }}
      >
        <div
          className="krum-segmented max-w-full overflow-x-auto"
          role="group"
          aria-label="Sample hangout bills"
        >
          {DEMO_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              aria-pressed={scenarioId === sc.id}
              onClick={() => handleSelectScenario(sc)}
              className="krum-segmented-btn min-h-8"
            >
              {t(sc.labelKey)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          <span
            className="font-medium hidden sm:inline"
            style={{ color: "var(--krum-muted)" }}
          >
            {t("demo_eyebrow")}
          </span>
          {hasEdited && (
            <button
              type="button"
              onClick={handleReset}
              className="krum-chip min-h-8 px-2.5 gap-1"
            >
              <RotateCcw className="size-3" />
              <span>{t("demo_reset")}</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr]">
        <div
          className="krum-canvas-bg p-4 sm:p-6 flex flex-col gap-3 lg:border-r"
          style={{ borderColor: "var(--krum-border)" }}
        >
          <p
            className="text-xs font-medium sm:hidden mb-0.5"
            style={{ color: "var(--krum-muted)" }}
          >
            {t("demo_eyebrow")}
          </p>

          {activeBill.items.map((item) => (
            <DemoItemCard
              key={item.id}
              item={item}
              participants={activeBill.participants}
              assignedSet={tetherSets.get(item.id) ?? new Set<string>()}
              onToggleParticipant={handleToggleParticipant}
              onToggleAll={handleToggleAll}
            />
          ))}
        </div>

        <DemoReceiptPane bill={activeBill} split={split} />
      </div>
    </div>
  );
}
