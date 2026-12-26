import LZString from "lz-string";
import { deflateSync, inflateSync } from "fflate";
import {
  CERAMIC_COLORS,
  CUSTOM_BADGE_PRESETS,
  EMOJI_PRESETS,
} from "./format.js";
import type {
  BillSession,
  CustomBadgeKey,
  Participant,
  ReceiptItem,
  Tether,
} from "../types/bill.js";

const VALID_CUSTOM_BADGES = new Set<string>(
  CUSTOM_BADGE_PRESETS.map((preset) => preset.key)
);

const V3_HASH_PATTERN = /^#S[0-9A-Z]+$/i;
const BASE36_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const BASE36_VALUES = new Map<string, number>(
  Array.from(BASE36_ALPHABET).map((ch, idx) => [ch, idx])
);

const ENVELOPE_V3_RAW = 0x03;
const ENVELOPE_V3_DEFLATED = 0x04;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function parseCustomBadgeKey(value: unknown): CustomBadgeKey | undefined {
  return typeof value === "string" && VALID_CUSTOM_BADGES.has(value)
    ? (value as CustomBadgeKey)
    : undefined;
}

export function isShareHash(hash: string): boolean {
  if (!hash) return false;
  return hash.startsWith("#share=") || (hash.length >= 3 && V3_HASH_PATTERN.test(hash));
}

interface Cursor {
  offset: number;
}

function writeVarint(out: number[], value: number): void {
  let v = Math.max(0, Math.floor(value));
  while (v >= 128) {
    out.push((v % 128) + 128);
    v = Math.floor(v / 128);
  }
  out.push(v);
}

function readVarint(bytes: Uint8Array, cursor: Cursor): number | null {
  let result = 0;
  let mult = 1;
  while (cursor.offset < bytes.length) {
    const byte = bytes[cursor.offset++];
    result += (byte % 128) * mult;
    if (byte < 128) {
      return Number.isSafeInteger(result) ? result : null;
    }
    mult *= 128;
    if (mult > Number.MAX_SAFE_INTEGER) return null;
  }
  return null;
}

function writeScaledAmount(out: number[], amount: number): void {
  const rounded = Math.max(0, Math.round(amount));
  if (rounded % 1000 === 0) {
    writeVarint(out, (rounded / 1000) * 4 + 2);
  } else if (rounded % 100 === 0) {
    writeVarint(out, (rounded / 100) * 4 + 1);
  } else {
    writeVarint(out, rounded * 4);
  }
}

function readScaledAmount(bytes: Uint8Array, cursor: Cursor): number | null {
  const raw = readVarint(bytes, cursor);
  if (raw === null) return null;
  const scale = raw % 4;
  const base = Math.floor(raw / 4);
  if (scale === 2) return base * 1000;
  if (scale === 1) return base * 100;
  return base;
}

function writeString(out: number[], value: string): void {
  const encoded = textEncoder.encode(value);
  writeVarint(out, encoded.length);
  for (let i = 0; i < encoded.length; i++) {
    out.push(encoded[i]);
  }
}

function readString(bytes: Uint8Array, cursor: Cursor): string | null {
  const len = readVarint(bytes, cursor);
  if (len === null || len < 0 || cursor.offset + len > bytes.length) {
    return null;
  }
  const str = textDecoder.decode(bytes.subarray(cursor.offset, cursor.offset + len));
  cursor.offset += len;
  return str;
}

function writeBitset(out: number[], count: number, indices: number[]): void {
  const byteLen = Math.ceil(count / 8);
  const start = out.length;
  for (let i = 0; i < byteLen; i++) {
    out.push(0);
  }
  for (const idx of indices) {
    if (idx >= 0 && idx < count) {
      out[start + (idx >> 3)] |= 1 << (idx & 7);
    }
  }
}

function readBitset(bytes: Uint8Array, cursor: Cursor, count: number): number[] | null {
  const byteLen = Math.ceil(count / 8);
  if (cursor.offset + byteLen > bytes.length) return null;
  const indices: number[] = [];
  for (let i = 0; i < count; i++) {
    const byte = bytes[cursor.offset + (i >> 3)];
    if ((byte & (1 << (i & 7))) !== 0) {
      indices.push(i);
    }
  }
  cursor.offset += byteLen;
  return indices;
}

function encodeBase36(bytes: Uint8Array): string {
  if (bytes.length === 0) return "";
  let leadingZeros = 0;
  while (leadingZeros < bytes.length && bytes[leadingZeros] === 0) {
    leadingZeros++;
  }
  const digits: number[] = [];
  for (let i = leadingZeros; i < bytes.length; i++) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] * 256;
      digits[j] = carry % 36;
      carry = Math.floor(carry / 36);
    }
    while (carry > 0) {
      digits.push(carry % 36);
      carry = Math.floor(carry / 36);
    }
  }
  let encoded = "0".repeat(leadingZeros);
  for (let i = digits.length - 1; i >= 0; i--) {
    encoded += BASE36_ALPHABET[digits[i]];
  }
  return encoded;
}

function decodeBase36(input: string): Uint8Array | null {
  if (!input || !/^[0-9A-Z]+$/i.test(input)) return null;
  const upper = input.toUpperCase();
  let leadingZeros = 0;
  while (leadingZeros < upper.length && upper[leadingZeros] === "0") {
    leadingZeros++;
  }
  const bytes: number[] = [];
  for (let i = leadingZeros; i < upper.length; i++) {
    const digit = BASE36_VALUES.get(upper[i]);
    if (digit === undefined) return null;
    let carry = digit;
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 36;
      bytes[j] = carry % 256;
      carry = Math.floor(carry / 256);
    }
    while (carry > 0) {
      bytes.push(carry % 256);
      carry = Math.floor(carry / 256);
    }
  }
  const out = new Uint8Array(leadingZeros + bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    out[leadingZeros + i] = bytes[bytes.length - 1 - i];
  }
  return out;
}

export function packBillBinaryV3(bill: BillSession): Uint8Array {
  const out: number[] = [];
  const pCount = bill.participants.length;
  const pIndexMap = new Map<string, number>();
  bill.participants.forEach((p, idx) => pIndexMap.set(p.id, idx));

  const billName = bill.billName || "";
  const paymentNote = bill.paymentNote || "";
  const tax = Math.max(0, Math.round(bill.tax || 0));
  const serviceCharge = Math.max(0, Math.round(bill.serviceCharge || 0));
  const discount = Math.max(0, Math.round(bill.discount || 0));
  const otherFees = Math.max(0, Math.round(bill.otherFees || 0));

  const payerIdx =
    bill.payerId !== null ? (pIndexMap.get(bill.payerId) ?? -1) : -1;
  const hasNonDefaultPayer =
    pCount > 0 && (bill.payerId === null || payerIdx > 0);

  const settledIndices: number[] = [];
  const settledSeen = new Set<number>();
  for (const id of bill.settledParticipantIds ?? []) {
    const idx = pIndexMap.get(id);
    if (idx !== undefined && !settledSeen.has(idx)) {
      settledSeen.add(idx);
      settledIndices.push(idx);
    }
  }

  const flags =
    (billName ? 0x01 : 0) |
    (paymentNote ? 0x02 : 0) |
    (tax > 0 ? 0x04 : 0) |
    (serviceCharge > 0 ? 0x08 : 0) |
    (discount > 0 ? 0x10 : 0) |
    (otherFees > 0 ? 0x20 : 0) |
    (hasNonDefaultPayer ? 0x40 : 0) |
    (settledIndices.length > 0 ? 0x80 : 0);

  out.push(flags);
  if (billName) writeString(out, billName);
  if (paymentNote) writeString(out, paymentNote);
  if (hasNonDefaultPayer) {
    writeVarint(out, bill.payerId === null ? 0 : payerIdx + 1);
  }
  if (tax > 0) writeScaledAmount(out, tax);
  if (serviceCharge > 0) writeScaledAmount(out, serviceCharge);
  if (discount > 0) writeScaledAmount(out, discount);
  if (otherFees > 0) writeScaledAmount(out, otherFees);

  writeVarint(out, pCount);
  for (const p of bill.participants) {
    const emojiIdx = EMOJI_PRESETS.indexOf(
      p.emoji as (typeof EMOJI_PRESETS)[number]
    );
    const colorIdx = CERAMIC_COLORS.findIndex(
      (c) => c.toLowerCase() === p.color.toLowerCase()
    );
    const badgeIdx = p.customBadgeKey
      ? CUSTOM_BADGE_PRESETS.findIndex((b) => b.key === p.customBadgeKey)
      : -1;

    const pFlag =
      (emojiIdx >= 0 ? 1 : 0) |
      (colorIdx >= 0 ? 2 : 0) |
      (badgeIdx >= 0 ? 4 : 0) |
      (colorIdx >= 0 ? colorIdx * 16 : 0);

    out.push(pFlag);
    writeString(out, p.name);
    if (emojiIdx >= 0) {
      out.push(emojiIdx);
    } else {
      writeString(out, p.emoji);
    }
    if (colorIdx < 0) {
      writeString(out, p.color);
    }
    if (badgeIdx >= 0) {
      out.push(badgeIdx);
    }
  }

  if (settledIndices.length > 0) {
    writeBitset(out, pCount, settledIndices);
  }

  const tetherMap = new Map<string, Set<number>>();
  for (const tether of bill.tethers) {
    let set = tetherMap.get(tether.itemId);
    if (!set) {
      set = new Set<number>();
      tetherMap.set(tether.itemId, set);
    }
    for (const pid of tether.participantIds) {
      const idx = pIndexMap.get(pid);
      if (idx !== undefined) {
        set.add(idx);
      }
    }
  }

  writeVarint(out, bill.items.length);
  for (const item of bill.items) {
    const assigned = Array.from(tetherMap.get(item.id) ?? []);
    const isAll = pCount > 0 && assigned.length === pCount;
    const isNone = assigned.length === 0;
    const qty = Math.max(1, Math.round(item.quantity || 1));
    const iFlag = (qty > 1 ? 1 : 0) | (isAll ? 4 : 0) | (isNone ? 8 : 0);

    out.push(iFlag);
    writeString(out, item.name);
    writeScaledAmount(out, item.price);
    if (qty > 1) {
      writeVarint(out, qty);
    }
    if (!isAll && !isNone) {
      writeBitset(out, pCount, assigned);
    }
  }

  return new Uint8Array(out);
}

export function unpackBillBinaryV3(bytes: Uint8Array): BillSession | null {
  if (bytes.length < 2) return null;
  const cursor: Cursor = { offset: 0 };
  const flags = bytes[cursor.offset++];

  const billName = flags & 0x01 ? readString(bytes, cursor) : "";
  if (billName === null) return null;

  const paymentNote = flags & 0x02 ? readString(bytes, cursor) : "";
  if (paymentNote === null) return null;

  const payerCode = flags & 0x40 ? readVarint(bytes, cursor) : null;
  if (flags & 0x40 && payerCode === null) return null;

  const tax = flags & 0x04 ? readScaledAmount(bytes, cursor) : 0;
  if (tax === null) return null;

  const serviceCharge = flags & 0x08 ? readScaledAmount(bytes, cursor) : 0;
  if (serviceCharge === null) return null;

  const discount = flags & 0x10 ? readScaledAmount(bytes, cursor) : 0;
  if (discount === null) return null;

  const otherFees = flags & 0x20 ? readScaledAmount(bytes, cursor) : 0;
  if (otherFees === null) return null;

  const pCount = readVarint(bytes, cursor);
  if (pCount === null || pCount > 500) return null;

  const participants: Participant[] = [];
  for (let i = 0; i < pCount; i++) {
    if (cursor.offset >= bytes.length) return null;
    const pFlag = bytes[cursor.offset++];

    const name = readString(bytes, cursor);
    if (name === null) return null;

    let emoji: string | null;
    if (pFlag & 1) {
      if (cursor.offset >= bytes.length) return null;
      const emojiIdx = bytes[cursor.offset++];
      emoji = emojiIdx < EMOJI_PRESETS.length ? EMOJI_PRESETS[emojiIdx] : null;
    } else {
      emoji = readString(bytes, cursor);
    }
    if (emoji === null) return null;

    let color: string | null;
    if (pFlag & 2) {
      const colorIdx = Math.floor(pFlag / 16);
      color = colorIdx < CERAMIC_COLORS.length ? CERAMIC_COLORS[colorIdx] : null;
    } else {
      color = readString(bytes, cursor);
    }
    if (color === null) return null;

    let customBadgeKey: CustomBadgeKey | undefined;
    if (pFlag & 4) {
      if (cursor.offset >= bytes.length) return null;
      const badgeIdx = bytes[cursor.offset++];
      if (badgeIdx >= CUSTOM_BADGE_PRESETS.length) return null;
      customBadgeKey = CUSTOM_BADGE_PRESETS[badgeIdx].key;
    }

    const participant: Participant = {
      id: `p${i + 1}`,
      name,
      emoji,
      color,
    };
    if (customBadgeKey) participant.customBadgeKey = customBadgeKey;
    participants.push(participant);
  }

  let settledParticipantIds: string[] = [];
  if (flags & 0x80) {
    const settledIndices = readBitset(bytes, cursor, pCount);
    if (settledIndices === null) return null;
    settledParticipantIds = settledIndices.map((idx) => participants[idx].id);
  }

  const iCount = readVarint(bytes, cursor);
  if (iCount === null || iCount > 2000) return null;

  const items: ReceiptItem[] = [];
  const tethers: Tether[] = [];

  for (let i = 0; i < iCount; i++) {
    if (cursor.offset >= bytes.length) return null;
    const iFlag = bytes[cursor.offset++];

    const name = readString(bytes, cursor);
    if (name === null) return null;

    const price = readScaledAmount(bytes, cursor);
    if (price === null) return null;

    const quantity = iFlag & 1 ? readVarint(bytes, cursor) : 1;
    if (quantity === null || quantity < 1) return null;

    const itemId = `i${i + 1}`;
    items.push({ id: itemId, name, price, quantity });

    const isAll = (iFlag & 4) !== 0;
    const isNone = (iFlag & 8) !== 0;

    if (isAll) {
      if (pCount > 0) {
        tethers.push({
          itemId,
          participantIds: participants.map((p) => p.id),
        });
      }
    } else if (!isNone) {
      const assignedIndices = readBitset(bytes, cursor, pCount);
      if (assignedIndices === null) return null;
      if (assignedIndices.length > 0) {
        tethers.push({
          itemId,
          participantIds: assignedIndices.map((idx) => participants[idx].id),
        });
      }
    }
  }

  if (cursor.offset !== bytes.length) return null;

  let payerId: string | null = participants[0]?.id ?? null;
  if (flags & 0x40 && payerCode !== null) {
    if (payerCode === 0) {
      payerId = null;
    } else {
      payerId = participants[payerCode - 1]?.id ?? participants[0]?.id ?? null;
    }
  }

  const now = new Date().toISOString();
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

const SHARE_PATH_PATTERN = /^\/s\/([0-9A-Z]+)\/?$/i;

export function extractShareCodeFromPath(pathname: string): string | null {
  if (!pathname) return null;
  const match = SHARE_PATH_PATTERN.exec(pathname);
  return match ? match[1].toUpperCase() : null;
}

export function encodeShareCode(bill: BillSession): string {
  const raw = packBillBinaryV3(bill);
  const deflated = deflateSync(raw, { level: 9 });
  const body = deflated.length < raw.length ? deflated : raw;
  const envelope = new Uint8Array(body.length + 1);
  envelope[0] = deflated.length < raw.length ? ENVELOPE_V3_DEFLATED : ENVELOPE_V3_RAW;
  envelope.set(body, 1);
  return encodeBase36(envelope);
}

export function decodeShareCode(code: string): BillSession | null {
  if (!code || !/^[0-9A-Z]+$/i.test(code)) return null;
  try {
    const envelope = decodeBase36(code);
    if (!envelope || envelope.length < 2) return null;
    const marker = envelope[0];
    const payload = envelope.subarray(1);
    let body: Uint8Array;
    if (marker === ENVELOPE_V3_RAW) {
      body = payload;
    } else if (marker === ENVELOPE_V3_DEFLATED) {
      body = inflateSync(payload);
    } else {
      return null;
    }
    return unpackBillBinaryV3(body);
  } catch {
    return null;
  }
}

export function encodeShareHash(bill: BillSession): string {
  return `#S${encodeShareCode(bill)}`;
}

export function decodeShareHash(hash: string): BillSession | null {
  if (!hash) return null;
  try {
    if (hash.startsWith("#share=")) {
      const compressed = hash.slice(7);
      if (!compressed) return null;
      const decompressed = LZString.decompressFromEncodedURIComponent(compressed);
      if (!decompressed) return null;
      const parsed: unknown = JSON.parse(decompressed);
      return unpackSharedBill(parsed);
    }

    if (V3_HASH_PATTERN.test(hash)) {
      return decodeShareCode(hash.slice(2));
    }

    return null;
  } catch {
    return null;
  }
}

export function buildShareUrl(bill: BillSession): string {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}/s/${encodeShareCode(bill)}`;
}
