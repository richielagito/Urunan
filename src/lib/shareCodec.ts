import LZString from "lz-string";
import { CUSTOM_BADGE_PRESETS } from "@/lib/format";
import type {
  BillSession,
  CustomBadgeKey,
  Participant,
  ReceiptItem,
  Tether,
} from "@/types/bill";

const VALID_CUSTOM_BADGES = new Set<string>(
  CUSTOM_BADGE_PRESETS.map((preset) => preset.key)
);

function parseCustomBadgeKey(value: unknown): CustomBadgeKey | undefined {
  return typeof value === "string" && VALID_CUSTOM_BADGES.has(value)
    ? (value as CustomBadgeKey)
    : undefined;
}

type PackedParticipant = [
  id: string,
  name: string,
  emoji: string,
  color: string,
  customBadgeKey?: CustomBadgeKey
];
type PackedItem = [id: string, name: string, price: number, quantity: number];
type PackedTether = [itemId: string, participantIds: string[]];
type PackedCharges = [tax: number, serviceCharge: number, discount: number, otherFees: number];
type PackedPayer = [
  payerId: string | null,
  paymentNote: string,
  settledIds?: string[]
];

export type PackedBillV2 = [
  PackedParticipant[],
  PackedItem[],
  PackedTether[],
  PackedCharges,
  string,
  PackedPayer
];

export function packBillForShare(bill: BillSession): PackedBillV2 {
  const packedParticipants: PackedParticipant[] = bill.participants.map((p) =>
    p.customBadgeKey
      ? [p.id, p.name, p.emoji, p.color, p.customBadgeKey]
      : [p.id, p.name, p.emoji, p.color]
  );
  const packedItems: PackedItem[] = bill.items.map((i) => [
    i.id,
    i.name,
    i.price,
    i.quantity,
  ]);
  const packedTethers: PackedTether[] = bill.tethers.map((t) => [
    t.itemId,
    t.participantIds,
  ]);
  const packedCharges: PackedCharges = [
    bill.tax || 0,
    bill.serviceCharge || 0,
    bill.discount || 0,
    bill.otherFees || 0,
  ];
  const settled = bill.settledParticipantIds ?? [];
  const packedPayer: PackedPayer =
    settled.length > 0
      ? [bill.payerId, bill.paymentNote || "", settled]
      : [bill.payerId, bill.paymentNote || ""];

  return [
    packedParticipants,
    packedItems,
    packedTethers,
    packedCharges,
    bill.billName || "",
    packedPayer,
  ];
}

function normalizeParticipants(raw: unknown): Participant[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry): Participant | null => {
      if (Array.isArray(entry) && entry.length >= 4) {
        const customBadgeKey = parseCustomBadgeKey(entry[4]);
        const participant: Participant = {
          id: String(entry[0]),
          name: String(entry[1]),
          emoji: String(entry[2]),
          color: String(entry[3]),
        };
        if (customBadgeKey) participant.customBadgeKey = customBadgeKey;
        return participant;
      }
      if (entry && typeof entry === "object" && "id" in entry && "name" in entry) {
        const obj = entry as Partial<Participant>;
        const customBadgeKey = parseCustomBadgeKey(obj.customBadgeKey);
        const participant: Participant = {
          id: String(obj.id),
          name: String(obj.name),
          emoji: typeof obj.emoji === "string" ? obj.emoji : "🦊",
          color: typeof obj.color === "string" ? obj.color : "#E85D3F",
        };
        if (customBadgeKey) participant.customBadgeKey = customBadgeKey;
        return participant;
      }
      return null;
    })
    .filter((p): p is Participant => p !== null);
}

function normalizeItems(raw: unknown): ReceiptItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry): ReceiptItem | null => {
      if (Array.isArray(entry) && entry.length >= 4) {
        return {
          id: String(entry[0]),
          name: String(entry[1]),
          price: Math.max(0, Number(entry[2]) || 0),
          quantity: Math.max(1, Number(entry[3]) || 1),
        };
      }
      if (entry && typeof entry === "object" && "id" in entry && "name" in entry) {
        const obj = entry as Partial<ReceiptItem>;
        return {
          id: String(obj.id),
          name: String(obj.name),
          price: Math.max(0, Number(obj.price) || 0),
          quantity: Math.max(1, Number(obj.quantity) || 1),
        };
      }
      return null;
    })
    .filter((i): i is ReceiptItem => i !== null);
}

function normalizeTethers(raw: unknown): Tether[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry): Tether | null => {
      if (Array.isArray(entry) && entry.length >= 2 && Array.isArray(entry[1])) {
        return {
          itemId: String(entry[0]),
          participantIds: entry[1].map(String),
        };
      }
      if (
        entry &&
        typeof entry === "object" &&
        "itemId" in entry &&
        "participantIds" in entry &&
        Array.isArray((entry as Tether).participantIds)
      ) {
        const obj = entry as Tether;
        return {
          itemId: String(obj.itemId),
          participantIds: obj.participantIds.map(String),
        };
      }
      return null;
    })
    .filter((t): t is Tether => t !== null);
}

export function unpackSharedBill(raw: unknown): BillSession | null {
  const now = new Date().toISOString();

  // Compact format: Krum v2 (length 6) or legacy Urunan v1 (length 3-5)
  if (Array.isArray(raw) && raw.length >= 3) {
    const [rawParticipants, rawItems, rawTethers, rawCharges, rawBillName, rawPayer] = raw;
    const participants = normalizeParticipants(rawParticipants);
    const items = normalizeItems(rawItems);
    const tethers = normalizeTethers(rawTethers);

    const tax = Array.isArray(rawCharges) ? Math.max(0, Number(rawCharges[0]) || 0) : 0;
    const serviceCharge = Array.isArray(rawCharges) ? Math.max(0, Number(rawCharges[1]) || 0) : 0;
    const discount = Array.isArray(rawCharges) ? Math.max(0, Number(rawCharges[2]) || 0) : 0;
    const otherFees = Array.isArray(rawCharges) ? Math.max(0, Number(rawCharges[3]) || 0) : 0;
    const billName = typeof rawBillName === "string" ? rawBillName : "";

    const payerId =
      Array.isArray(rawPayer) && typeof rawPayer[0] === "string"
        ? rawPayer[0]
        : participants[0]?.id ?? null;
    const paymentNote =
      Array.isArray(rawPayer) && typeof rawPayer[1] === "string" ? rawPayer[1] : "";
    const settledParticipantIds =
      Array.isArray(rawPayer) && Array.isArray(rawPayer[2])
        ? rawPayer[2].map(String)
        : [];

    return {
      id: `shared_${Date.now()}`,
      billName,
      createdAt: now,
      updatedAt: now,
      participants,
      items,
      tethers,
      tax,
      serviceCharge,
      discount,
      otherFees,
      payerId,
      paymentNote,
      settledParticipantIds,
    };
  }

  // Legacy full JSON object format
  if (raw && typeof raw === "object" && "participants" in raw) {
    const obj = raw as Record<string, unknown>;
    if (!Array.isArray(obj.participants)) return null;
    const participants = normalizeParticipants(obj.participants);
    const items = normalizeItems(obj.items);
    const tethers = normalizeTethers(obj.tethers);

    return {
      id: typeof obj.id === "string" ? obj.id : `shared_${Date.now()}`,
      billName: typeof obj.billName === "string" ? obj.billName : "",
      createdAt: typeof obj.createdAt === "string" ? obj.createdAt : now,
      updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : now,
      participants,
      items,
      tethers,
      tax: Math.max(0, Number(obj.tax) || 0),
      serviceCharge: Math.max(0, Number(obj.serviceCharge) || 0),
      discount: Math.max(0, Number(obj.discount) || 0),
      otherFees: Math.max(0, Number(obj.otherFees) || 0),
      payerId:
        typeof obj.payerId === "string"
          ? obj.payerId
          : participants[0]?.id ?? null,
      paymentNote: typeof obj.paymentNote === "string" ? obj.paymentNote : "",
    };
  }

  return null;
}

export function encodeShareHash(bill: BillSession): string {
  const packed = packBillForShare(bill);
  const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(packed));
  return `#share=${compressed}`;
}

export function decodeShareHash(hash: string): BillSession | null {
  if (!hash || !hash.startsWith("#share=")) return null;
  try {
    const compressed = hash.slice(7);
    if (!compressed) return null;
    const decompressed = LZString.decompressFromEncodedURIComponent(compressed);
    if (!decompressed) return null;
    const parsed: unknown = JSON.parse(decompressed);
    return unpackSharedBill(parsed);
  } catch {
    return null;
  }
}

export function buildShareUrl(bill: BillSession): string {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}/app${encodeShareHash(bill)}`;
}
