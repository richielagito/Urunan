import type {
  BillSession,
  GamifiedBadge,
  ParticipantExtraCharges,
  ReceiptItem,
  SettlementTransfer,
  SplitCalculation,
} from "@/types/bill";

/**
 * Reconciles raw float amounts to integer Rupiah values using the
 * Largest Remainder Method so per-person totals sum exactly to targetSum.
 */
function reconcileToIntegers(
  rawValues: Record<string, number>,
  ids: string[],
  targetSum: number
): Record<string, number> {
  const result: Record<string, number> = {};
  if (ids.length === 0) return result;

  const floored: Array<{ id: string; value: number; remainder: number }> = [];
  let sumFloor = 0;

  for (const id of ids) {
    const raw = rawValues[id] ?? 0;
    const base = Math.floor(raw);
    sumFloor += base;
    floored.push({ id, value: base, remainder: raw - base });
  }

  let unitsToDistribute = Math.round(targetSum) - sumFloor;

  if (unitsToDistribute > 0) {
    const sorted = [...floored].sort((a, b) => b.remainder - a.remainder);
    let idx = 0;
    while (unitsToDistribute > 0) {
      sorted[idx % sorted.length].value += 1;
      unitsToDistribute -= 1;
      idx += 1;
    }
  } else if (unitsToDistribute < 0) {
    const sorted = [...floored].sort((a, b) => a.remainder - b.remainder);
    let idx = 0;
    while (unitsToDistribute < 0) {
      sorted[idx % sorted.length].value -= 1;
      unitsToDistribute += 1;
      idx += 1;
    }
  }

  for (const entry of floored) {
    result[entry.id] = entry.value;
  }
  return result;
}

export function calculateSplit(bill: BillSession): SplitCalculation {
  const individualItemSubtotals: Record<string, number> = {};
  const rawTotals: Record<string, number> = {};
  const participantExtras: Record<string, ParticipantExtraCharges> = {};
  const validParticipantIds = new Set(bill.participants.map((p) => p.id));
  const tetherByItemId = new Map(bill.tethers.map((t) => [t.itemId, t]));
  const settledSet = new Set(bill.settledParticipantIds ?? []);

  for (const p of bill.participants) {
    individualItemSubtotals[p.id] = 0;
    rawTotals[p.id] = 0;
    participantExtras[p.id] = {
      tax: 0,
      serviceCharge: 0,
      otherFees: 0,
      discount: 0,
    };
  }

  let itemSubtotal = 0;
  let assignedSubtotal = 0;
  let unassignedItemCount = 0;

  for (const item of bill.items) {
    const lineTotal = item.price * item.quantity;
    itemSubtotal += lineTotal;

    const tether = tetherByItemId.get(item.id);
    const validAssignees = tether
      ? Array.from(
          new Set(tether.participantIds.filter((pid) => validParticipantIds.has(pid)))
        )
      : [];

    if (validAssignees.length === 0) {
      unassignedItemCount += 1;
      continue;
    }

    assignedSubtotal += lineTotal;
    const share = lineTotal / validAssignees.length;
    for (const pid of validAssignees) {
      individualItemSubtotals[pid] += share;
    }
  }

  const tax = Math.max(0, bill.tax || 0);
  const serviceCharge = Math.max(0, bill.serviceCharge || 0);
  const otherFees = Math.max(0, bill.otherFees || 0);
  const discount = Math.max(0, bill.discount || 0);
  const extraCharges = tax + serviceCharge + otherFees - discount;

  // Distribute extra charges across assignedSubtotal so partial splits never lose charges
  const activeParticipantIds: string[] = [];
  if (assignedSubtotal > 0) {
    for (const p of bill.participants) {
      const proportion = individualItemSubtotals[p.id] / assignedSubtotal;
      participantExtras[p.id] = {
        tax: tax * proportion,
        serviceCharge: serviceCharge * proportion,
        otherFees: otherFees * proportion,
        discount: discount * proportion,
      };
      rawTotals[p.id] = individualItemSubtotals[p.id] + extraCharges * proportion;
      if (individualItemSubtotals[p.id] > 0) {
        activeParticipantIds.push(p.id);
      }
    }
  } else if (bill.participants.length > 0 && extraCharges !== 0) {
    const equalProportion = 1 / bill.participants.length;
    for (const p of bill.participants) {
      participantExtras[p.id] = {
        tax: tax * equalProportion,
        serviceCharge: serviceCharge * equalProportion,
        otherFees: otherFees * equalProportion,
        discount: discount * equalProportion,
      };
      rawTotals[p.id] = extraCharges * equalProportion;
      activeParticipantIds.push(p.id);
    }
  }

  const totalReceiptCost = itemSubtotal + extraCharges;
  const activeTargetSum =
    assignedSubtotal > 0 ? assignedSubtotal + extraCharges : extraCharges;

  const individualTotals: Record<string, number> = {};
  for (const p of bill.participants) {
    individualTotals[p.id] = 0;
  }
  if (activeParticipantIds.length > 0) {
    const reconciled = reconcileToIntegers(
      rawTotals,
      activeParticipantIds,
      activeTargetSum
    );
    for (const id of activeParticipantIds) {
      individualTotals[id] = reconciled[id];
    }
  }

  const isSplitComplete = bill.items.length > 0 && unassignedItemCount === 0;

  // Gamified spending badges
  const badges: Record<string, GamifiedBadge | null> = {};
  const activeTotals = bill.participants
    .map((p) => individualTotals[p.id] ?? 0)
    .filter((value) => value > 0);
  const maxVal = activeTotals.length > 0 ? Math.max(...activeTotals) : 0;
  const minVal = activeTotals.length > 0 ? Math.min(...activeTotals) : 0;
  const hasSpread = activeTotals.length > 1 && maxVal !== minVal;

  for (const p of bill.participants) {
    const total = individualTotals[p.id] ?? 0;
    if (total <= 0) {
      badges[p.id] = { key: "beban", icon: "💤", labelKey: "badge_beban" };
    } else if (hasSpread && total === maxVal) {
      badges[p.id] = { key: "sultan", icon: "👑", labelKey: "badge_sultan" };
    } else if (hasSpread && total === minVal) {
      badges[p.id] = { key: "hemat", icon: "🪙", labelKey: "badge_hemat" };
    } else {
      badges[p.id] = { key: "balance", icon: "⚖️", labelKey: "badge_balance" };
    }
  }

  // Settlement transfers to who paid (Yang Nalangin)
  const payer =
    bill.participants.find((p) => p.id === bill.payerId) ??
    bill.participants[0] ??
    null;

  const transfers: SettlementTransfer[] = [];
  if (payer) {
    for (const p of bill.participants) {
      const owed = individualTotals[p.id] ?? 0;
      if (p.id !== payer.id && owed > 0) {
        transfers.push({
          from: p,
          to: payer,
          amount: owed,
          isSettled: settledSet.has(p.id),
        });
      }
    }
  }

  return {
    itemSubtotal,
    assignedSubtotal,
    unassignedItemCount,
    totalReceiptCost,
    isSplitComplete,
    individualItemSubtotals,
    individualTotals,
    participantExtras,
    badges,
    payer,
    transfers,
  };
}

export function getParticipantItems(
  bill: BillSession,
  participantId: string
): Array<{ item: ReceiptItem; splitCost: number; splitCount: number }> {
  const validParticipantIds = new Set(bill.participants.map((p) => p.id));
  const itemById = new Map(bill.items.map((item) => [item.id, item]));
  const result: Array<{ item: ReceiptItem; splitCost: number; splitCount: number }> = [];

  for (const tether of bill.tethers) {
    const validAssignees = Array.from(
      new Set(tether.participantIds.filter((pid) => validParticipantIds.has(pid)))
    );
    if (!validAssignees.includes(participantId)) continue;
    const item = itemById.get(tether.itemId);
    if (!item) continue;

    result.push({
      item,
      splitCost: (item.price * item.quantity) / validAssignees.length,
      splitCount: validAssignees.length,
    });
  }

  return result;
}
