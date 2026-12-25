import { describe, it, expect } from "vitest";
import { calculateSplit, getParticipantItems } from "@/lib/splitMath";
import type { BillSession } from "@/types/bill";

function makeBill(overrides: Partial<BillSession> = {}): BillSession {
  return {
    id: "b1",
    billName: "Test Dinner",
    createdAt: "2026-12-24T00:00:00.000Z",
    updatedAt: "2026-12-24T00:00:00.000Z",
    participants: [
      { id: "p1", name: "Siti", emoji: "🦊", color: "#E85D3F" },
      { id: "p2", name: "Budi", emoji: "🐼", color: "#2E8B67" },
      { id: "p3", name: "Tejo", emoji: "🐨", color: "#3B7DDD" },
    ],
    items: [
      { id: "i1", name: "Bakmi", price: 60000, quantity: 1 },
      { id: "i2", name: "Kopi", price: 40000, quantity: 1 },
    ],
    tethers: [
      { itemId: "i1", participantIds: ["p1", "p2"] },
      { itemId: "i2", participantIds: ["p1"] },
    ],
    tax: 10000,
    serviceCharge: 5000,
    discount: 5000,
    otherFees: 0,
    payerId: "p1",
    paymentNote: "BCA 1234",
    ...overrides,
  };
}

describe("calculateSplit", () => {
  it("distributes items and proportional extra charges cleanly on a full split", () => {
    const bill = makeBill();
    const calc = calculateSplit(bill);

    expect(calc.itemSubtotal).toBe(100000);
    expect(calc.assignedSubtotal).toBe(100000);
    expect(calc.unassignedItemCount).toBe(0);
    expect(calc.isSplitComplete).toBe(true);
    expect(calc.totalReceiptCost).toBe(110000); // 100k + 10k + 5k - 5k

    // p1: 30k + 40k = 70k (70% of 100k) -> +7k extras = 77k
    // p2: 30k (30% of 100k) -> +3k extras = 33k
    // p3: 0 -> 0
    expect(calc.individualTotals.p1).toBeCloseTo(77000, 2);
    expect(calc.individualTotals.p2).toBeCloseTo(33000, 2);
    expect(calc.individualTotals.p3).toBe(0);
  });

  it("distributes extra charges across assignedSubtotal during partial splits", () => {
    const bill = makeBill({
      items: [
        { id: "i1", name: "Assigned", price: 50000, quantity: 1 },
        { id: "i2", name: "Unassigned", price: 50000, quantity: 1 },
      ],
      tethers: [{ itemId: "i1", participantIds: ["p1", "p2"] }],
      tax: 10000,
      serviceCharge: 0,
      discount: 0,
      otherFees: 0,
    });

    const calc = calculateSplit(bill);
    expect(calc.isSplitComplete).toBe(false);
    expect(calc.unassignedItemCount).toBe(1);
    expect(calc.assignedSubtotal).toBe(50000);

    // Extra 10k distributed 50/50 over assignedSubtotal (NOT lost to unassigned 50k)
    expect(calc.individualTotals.p1).toBeCloseTo(30000, 2);
    expect(calc.individualTotals.p2).toBeCloseTo(30000, 2);
    expect(calc.participantExtras.p1.tax).toBeCloseTo(5000, 2);
    expect(calc.participantExtras.p2.tax).toBeCloseTo(5000, 2);
  });

  it("splits extra charges equally when no items are assigned yet", () => {
    const bill = makeBill({
      items: [],
      tethers: [],
      tax: 9000,
      serviceCharge: 0,
      discount: 0,
      otherFees: 0,
    });

    const calc = calculateSplit(bill);
    expect(calc.isSplitComplete).toBe(false);
    expect(calc.individualTotals.p1).toBeCloseTo(3000, 2);
    expect(calc.individualTotals.p2).toBeCloseTo(3000, 2);
    expect(calc.individualTotals.p3).toBeCloseTo(3000, 2);
  });

  it("assigns gamified badges and settlement transfers accurately", () => {
    const bill = makeBill();
    const calc = calculateSplit(bill);

    expect(calc.badges.p1?.key).toBe("sultan");
    expect(calc.badges.p2?.key).toBe("hemat");
    expect(calc.badges.p3?.key).toBe("beban");

    expect(calc.payer?.id).toBe("p1");
    expect(calc.transfers).toHaveLength(1);
    expect(calc.transfers[0].from.id).toBe("p2");
    expect(calc.transfers[0].to.id).toBe("p1");
    expect(calc.transfers[0].amount).toBeCloseTo(33000, 2);
  });

  it("marks everyone balanced when active totals are equal", () => {
    const bill = makeBill({
      participants: [
        { id: "p1", name: "Siti", emoji: "🦊", color: "#E85D3F" },
        { id: "p2", name: "Budi", emoji: "🐼", color: "#2E8B67" },
      ],
      items: [{ id: "i1", name: "Pizza", price: 100000, quantity: 1 }],
      tethers: [{ itemId: "i1", participantIds: ["p1", "p2"] }],
      tax: 0,
      serviceCharge: 0,
      discount: 0,
    });

    const calc = calculateSplit(bill);
    expect(calc.badges.p1?.key).toBe("balance");
    expect(calc.badges.p2?.key).toBe("balance");
  });

  it("filters out stale participant IDs in getParticipantItems and split math", () => {
    const bill = makeBill({
      tethers: [{ itemId: "i1", participantIds: ["p1", "ghost_id"] }],
    });

    const calc = calculateSplit(bill);
    expect(calc.individualItemSubtotals.p1).toBe(60000);
    const items = getParticipantItems(bill, "p1");
    expect(items).toHaveLength(1);
    expect(items[0].splitCount).toBe(1);
    expect(items[0].splitCost).toBe(60000);
  });

  it("reconciles uneven 3-way splits to exact integer Rupiah summing to totalReceiptCost", () => {
    const bill = makeBill({
      items: [{ id: "i1", name: "Platter", price: 100000, quantity: 1 }],
      tethers: [{ itemId: "i1", participantIds: ["p1", "p2", "p3"] }],
      tax: 10000,
      serviceCharge: 0,
      discount: 0,
      otherFees: 0,
    });

    const calc = calculateSplit(bill);
    const values = Object.values(calc.individualTotals);
    for (const val of values) {
      expect(Number.isInteger(val)).toBe(true);
    }
    const sum = values.reduce((acc, v) => acc + v, 0);
    expect(sum).toBe(calc.totalReceiptCost);
    expect(sum).toBe(110000);
  });

  it("reflects settledParticipantIds in transfer isSettled flags", () => {
    const bill = makeBill({ settledParticipantIds: ["p2"] });
    const calc = calculateSplit(bill);

    expect(calc.transfers).toHaveLength(1);
    expect(calc.transfers[0].from.id).toBe("p2");
    expect(calc.transfers[0].isSettled).toBe(true);
  });

  it("assigns smart auto badges for middle spenders including donatur, kafein, sosialita, solo, and nyemil", () => {
    const bill = makeBill({
      participants: [
        { id: "p_max", name: "Sultan", emoji: "🦁", color: "#E85D3F" },
        { id: "p_payer", name: "Nalangin", emoji: "🦊", color: "#2E8B67" },
        { id: "p_coffee", name: "Ngopi", emoji: "🐼", color: "#3B7DDD" },
        { id: "p_share", name: "Patung", emoji: "🐨", color: "#CC8B18" },
        { id: "p_solo", name: "Solo", emoji: "🐱", color: "#8F56B8" },
        { id: "p_snack", name: "Ngemil", emoji: "🐸", color: "#D45B7A" },
        { id: "p_min", name: "Hemat", emoji: "🐶", color: "#26888A" },
      ],
      items: [
        { id: "i_steak", name: "Wagyu Steak", price: 200000, quantity: 1 },
        { id: "i_mid1", name: "Nasi Goreng", price: 60000, quantity: 1 },
        { id: "i_kopi", name: "Es Kopi Latte", price: 50000, quantity: 1 },
        { id: "i_sh1", name: "Dimsum", price: 50000, quantity: 1 },
        { id: "i_sh2", name: "Pizza", price: 50000, quantity: 1 },
        { id: "i_solo", name: "Ramen Special", price: 45000, quantity: 1 },
        { id: "i_snack", name: "Kentang Goreng", price: 60000, quantity: 1 },
        { id: "i_min", name: "Air Mineral", price: 10000, quantity: 1 },
      ],
      tethers: [
        { itemId: "i_steak", participantIds: ["p_max"] },
        { itemId: "i_mid1", participantIds: ["p_payer"] },
        { itemId: "i_kopi", participantIds: ["p_coffee"] },
        { itemId: "i_sh1", participantIds: ["p_share", "p_snack"] },
        { itemId: "i_sh2", participantIds: ["p_share", "p_max"] },
        { itemId: "i_solo", participantIds: ["p_solo"] },
        { itemId: "i_snack", participantIds: ["p_snack"] },
        { itemId: "i_min", participantIds: ["p_min"] },
      ],
      tax: 0,
      serviceCharge: 0,
      discount: 0,
      otherFees: 0,
      payerId: "p_payer",
    });

    const calc = calculateSplit(bill);
    expect(calc.badges.p_max?.key).toBe("sultan");
    expect(calc.badges.p_min?.key).toBe("hemat");
    expect(calc.badges.p_payer?.key).toBe("donatur");
    expect(calc.badges.p_coffee?.key).toBe("kafein");
    expect(calc.badges.p_share?.key).toBe("sosialita");
    expect(calc.badges.p_solo?.key).toBe("solo");

    // Verify nyemil specifically when a middle spender has exactly 1 shared item
    const snackBill = makeBill({
      participants: [
        { id: "a", name: "Max", emoji: "🦁", color: "#E85D3F" },
        { id: "b", name: "Mid", emoji: "🐸", color: "#2E8B67" },
        { id: "c", name: "Min", emoji: "🐶", color: "#3B7DDD" },
      ],
      items: [
        { id: "i1", name: "Steak", price: 100000, quantity: 1 },
        { id: "i2", name: "Kentang", price: 60000, quantity: 1 },
        { id: "i3", name: "Tahu", price: 10000, quantity: 1 },
      ],
      tethers: [
        { itemId: "i1", participantIds: ["a"] },
        { itemId: "i2", participantIds: ["b", "c"] },
        { itemId: "i3", participantIds: ["c"] },
      ],
      tax: 0,
      serviceCharge: 0,
      discount: 0,
      otherFees: 0,
      payerId: "a",
    });
    const snackCalc = calculateSplit(snackBill);
    // Mid total = 30k, Max = 100k, Min = 40k -> swap values so Mid is strictly between Min and Max
    const snackMidBill = makeBill({
      participants: snackBill.participants,
      items: [
        { id: "i1", name: "Steak", price: 100000, quantity: 1 },
        { id: "i2", name: "Kentang", price: 60000, quantity: 1 },
        { id: "i3", name: "Tahu", price: 10000, quantity: 1 },
      ],
      tethers: [
        { itemId: "i1", participantIds: ["a"] },
        { itemId: "i2", participantIds: ["a", "b"] },
        { itemId: "i3", participantIds: ["c"] },
      ],
      tax: 0,
      serviceCharge: 0,
      discount: 0,
      otherFees: 0,
      payerId: "a",
    });
    expect(snackCalc.badges.a?.key).toBe("sultan");
    expect(calculateSplit(snackMidBill).badges.b?.key).toBe("nyemil");
  });

  it("lets customBadgeKey override automatic spending badges", () => {
    const bill = makeBill({
      participants: [
        {
          id: "p1",
          name: "Siti",
          emoji: "🦊",
          color: "#E85D3F",
          customBadgeKey: "ultah",
        },
        { id: "p2", name: "Budi", emoji: "🐼", color: "#2E8B67" },
      ],
    });
    const calc = calculateSplit(bill);
    expect(calc.badges.p1?.key).toBe("ultah");
    expect(calc.badges.p1?.icon).toBe("🎂");
    expect(calc.badges.p2?.key).toBe("hemat");
  });
});
