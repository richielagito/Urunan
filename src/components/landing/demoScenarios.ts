import type { BillSession } from "@/types/bill";
import { CERAMIC_COLORS } from "@/lib/format";

export type DemoScenarioId = "sate" | "hotpot" | "coffee";

export interface DemoScenario {
  id: DemoScenarioId;
  labelKey: string;
  bill: BillSession;
}

export const DEMO_SCENARIOS: ReadonlyArray<DemoScenario> = [
  {
    id: "sate",
    labelKey: "demo_preset_sate",
    bill: {
      id: "demo_sate",
      billName: "Sate Senayan",
      createdAt: "2026-12-26T00:00:00.000Z",
      updatedAt: "2026-12-26T00:00:00.000Z",
      participants: [
        {
          id: "p1",
          name: "Siti",
          emoji: "🦊",
          color: CERAMIC_COLORS[0],
          customBadgeKey: "ultah",
        },
        { id: "p2", name: "Budi", emoji: "🐼", color: CERAMIC_COLORS[1] },
        { id: "p3", name: "Tejo", emoji: "🐨", color: CERAMIC_COLORS[2] },
      ],
      items: [
        { id: "i1", name: "Bakmi Ayam", price: 45000, quantity: 1 },
        { id: "i2", name: "Es Kopi Susu", price: 28000, quantity: 2 },
        { id: "i3", name: "Pangsit Goreng", price: 32000, quantity: 1 },
      ],
      tethers: [
        { itemId: "i1", participantIds: ["p1", "p2"] },
        { itemId: "i2", participantIds: ["p1", "p3"] },
        { itemId: "i3", participantIds: ["p1", "p2", "p3"] },
      ],
      tax: 13300,
      serviceCharge: 6650,
      discount: 0,
      otherFees: 0,
      payerId: "p1",
      paymentNote: "BCA 1234-5678-90 a.n. Siti",
    },
  },
  {
    id: "hotpot",
    labelKey: "demo_preset_hotpot",
    bill: {
      id: "demo_hotpot",
      billName: "Haidilao Gandaria",
      createdAt: "2026-12-26T00:00:00.000Z",
      updatedAt: "2026-12-26T00:00:00.000Z",
      participants: [
        { id: "p1", name: "Siti", emoji: "🦊", color: CERAMIC_COLORS[0] },
        {
          id: "p2",
          name: "Budi",
          emoji: "🐼",
          color: CERAMIC_COLORS[1],
          customBadgeKey: "sopir",
        },
        { id: "p3", name: "Tejo", emoji: "🐨", color: CERAMIC_COLORS[2] },
        { id: "p4", name: "Rina", emoji: "🐱", color: CERAMIC_COLORS[3] },
      ],
      items: [
        { id: "h1", name: "Kuah Mala & Tomat", price: 145000, quantity: 1 },
        { id: "h2", name: "US Shortplate Beef", price: 118000, quantity: 2 },
        { id: "h3", name: "Pasta Udang", price: 89000, quantity: 1 },
        { id: "h4", name: "Es Teh Manis", price: 18000, quantity: 4 },
      ],
      tethers: [
        { itemId: "h1", participantIds: ["p1", "p2", "p3", "p4"] },
        { itemId: "h2", participantIds: ["p1", "p2", "p3"] },
        { itemId: "h3", participantIds: ["p1", "p4"] },
        { itemId: "h4", participantIds: ["p1", "p2", "p3", "p4"] },
      ],
      tax: 54200,
      serviceCharge: 37940,
      discount: 0,
      otherFees: 0,
      payerId: "p2",
      paymentNote: "Mandiri 1320012345678 a.n. Budi",
    },
  },
  {
    id: "coffee",
    labelKey: "demo_preset_coffee",
    bill: {
      id: "demo_coffee",
      billName: "Kopi Tuku Kemang",
      createdAt: "2026-12-26T00:00:00.000Z",
      updatedAt: "2026-12-26T00:00:00.000Z",
      participants: [
        { id: "p1", name: "Rina", emoji: "🐱", color: CERAMIC_COLORS[5] },
        {
          id: "p2",
          name: "Tejo",
          emoji: "🐨",
          color: CERAMIC_COLORS[2],
          customBadgeKey: "gajian",
        },
        { id: "p3", name: "Siti", emoji: "🦊", color: CERAMIC_COLORS[0] },
      ],
      items: [
        { id: "c1", name: "Kopi Susu Tetangga", price: 23000, quantity: 3 },
        { id: "c2", name: "Donat Kampung", price: 14000, quantity: 2 },
        { id: "c3", name: "Matcha Latte", price: 32000, quantity: 1 },
      ],
      tethers: [
        { itemId: "c1", participantIds: ["p1", "p2", "p3"] },
        { itemId: "c2", participantIds: ["p1", "p2"] },
        { itemId: "c3", participantIds: ["p3"] },
      ],
      tax: 12900,
      serviceCharge: 0,
      discount: 0,
      otherFees: 0,
      payerId: "p1",
      paymentNote: "GoPay 0812-3456-7890 a.n. Rina",
    },
  },
];
