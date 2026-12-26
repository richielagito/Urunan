import { describe, it, expect } from "vitest";
import LZString from "lz-string";
import QRCode from "qrcode";
import {
  encodeShareCode,
  decodeShareCode,
  encodeShareHash,
  decodeShareHash,
  extractShareCodeFromPath,
  buildShareUrl,
  isShareHash,
  packBillForShare,
} from "@/lib/shareCodec";
import { calculateSplit } from "@/lib/splitMath";
import type { BillSession } from "@/types/bill";

const SAMPLE_BILL: BillSession = {
  id: "b_test",
  billName: "Ramen Senopati",
  createdAt: "2026-12-24T00:00:00.000Z",
  updatedAt: "2026-12-24T00:00:00.000Z",
  participants: [
    { id: "p1", name: "Siti", emoji: "🦊", color: "#E85D3F" },
    { id: "p2", name: "Budi", emoji: "🐼", color: "#2E8B67" },
  ],
  items: [{ id: "i1", name: "Tantanmen", price: 65000, quantity: 2 }],
  tethers: [{ itemId: "i1", participantIds: ["p1", "p2"] }],
  tax: 13000,
  serviceCharge: 6500,
  discount: 5000,
  otherFees: 2000,
  payerId: "p2",
  paymentNote: "GoPay 0812-3456-7890",
};

describe("shareCodec", () => {
  it("validates both compact #S and legacy #share= hashes in isShareHash", () => {
    expect(isShareHash("#S123ABC")).toBe(true);
    expect(isShareHash("#s123abc")).toBe(true);
    expect(isShareHash("#share=abc")).toBe(true);
    expect(isShareHash("")).toBe(false);
    expect(isShareHash("#")).toBe(false);
    expect(isShareHash("#other=1")).toBe(false);
    expect(isShareHash("#S")).toBe(false);
  });

  it("round-trips Krum v3 compact binary Base36 share hash with payer & payment note", () => {
    const hash = encodeShareHash(SAMPLE_BILL);
    expect(hash.startsWith("#S")).toBe(true);
    expect(/^#S[0-9A-Z]+$/.test(hash)).toBe(true);

    const decoded = decodeShareHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.billName).toBe("Ramen Senopati");
    expect(decoded?.participants).toEqual(SAMPLE_BILL.participants);
    expect(decoded?.items).toEqual(SAMPLE_BILL.items);
    expect(decoded?.tethers).toEqual(SAMPLE_BILL.tethers);
    expect(decoded?.tax).toBe(13000);
    expect(decoded?.serviceCharge).toBe(6500);
    expect(decoded?.discount).toBe(5000);
    expect(decoded?.otherFees).toBe(2000);
    expect(decoded?.payerId).toBe("p2");
    expect(decoded?.paymentNote).toBe("GoPay 0812-3456-7890");
  });

  it("decodes legacy Urunan v1 compact array URLs without payer fields", () => {
    const legacyV1 = [
      [["p1", "Siti", "🦊", "#ec4899"]],
      [["i1", "Pizza", 100000, 1]],
      [["i1", ["p1"]]],
      [10000, 5000, 0, 0],
      "Pizza Place",
    ];
    const hash = `#share=${LZString.compressToEncodedURIComponent(
      JSON.stringify(legacyV1)
    )}`;
    const decoded = decodeShareHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.billName).toBe("Pizza Place");
    expect(decoded?.tax).toBe(10000);
    expect(decoded?.payerId).toBe("p1");
    expect(decoded?.paymentNote).toBe("");
  });

  it("decodes legacy full JSON object payloads", () => {
    const legacyObj = {
      participants: [{ id: "p1", name: "Alice", emoji: "🐱", color: "#3B7DDD" }],
      items: [{ id: "i1", name: "Matcha", price: 35000, quantity: 1 }],
      tethers: [{ itemId: "i1", participantIds: ["p1"] }],
      tax: 3500,
    };
    const hash = `#share=${LZString.compressToEncodedURIComponent(
      JSON.stringify(legacyObj)
    )}`;
    const decoded = decodeShareHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.participants[0].name).toBe("Alice");
    expect(decoded?.items[0].name).toBe("Matcha");
    expect(decoded?.tax).toBe(3500);
    expect(decoded?.payerId).toBe("p1");
  });

  it("returns null gracefully on empty or corrupted hashes", () => {
    expect(decodeShareHash("")).toBeNull();
    expect(decodeShareHash("#other=abc")).toBeNull();
    expect(decodeShareHash("#share=")).toBeNull();
    expect(decodeShareHash("#share=not-valid-compressed-data!!!")).toBeNull();
    expect(decodeShareHash("#S")).toBeNull();
    expect(decodeShareHash("#SINVALID-CHAR!")).toBeNull();
    expect(decodeShareHash("#SZZZZZZ")).toBeNull();
  });

  it("round-trips optional customBadgeKey and omits 5th element in v2 packer when unset", () => {
    const withTitle: BillSession = {
      ...SAMPLE_BILL,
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
    };

    const packed = packBillForShare(withTitle);
    expect(packed[0][0]).toHaveLength(5);
    expect(packed[0][0][4]).toBe("ultah");
    expect(packed[0][1]).toHaveLength(4);

    const decoded = decodeShareHash(encodeShareHash(withTitle));
    expect(decoded?.participants[0].customBadgeKey).toBe("ultah");
    expect(decoded?.participants[1].customBadgeKey).toBeUndefined();
  });

  it("round-trips complex bills (>8 participants, custom emoji/color, null payer, settled IDs, non-100 prices) with identical split totals", () => {
    const complex: BillSession = {
      id: "bill_complex_99",
      billName: "Haidilao Bareng Kantor",
      createdAt: "2026-12-25T00:00:00.000Z",
      updatedAt: "2026-12-25T00:00:00.000Z",
      participants: [
        { id: "p_1766649001001_a1", name: "Siti", emoji: "🦊", color: "#E85D3F", customBadgeKey: "ultah" },
        { id: "p_1766649001002_b2", name: "Budi", emoji: "🦚", color: "#123456" },
        { id: "p_1766649001003_c3", name: "Tejo", emoji: "🐨", color: "#3B7DDD" },
        { id: "p_1766649001004_d4", name: "Rina", emoji: "🐱", color: "#CC8B18" },
        { id: "p_1766649001005_e5", name: "Agus", emoji: "🐶", color: "#8F56B8" },
        { id: "p_1766649001006_f6", name: "Dewi", emoji: "🐸", color: "#D45B7A" },
        { id: "p_1766649001007_g7", name: "Rafi", emoji: "🦁", color: "#26888A" },
        { id: "p_1766649001008_h8", name: "Nadia", emoji: "🐯", color: "#6C8B3E" },
        { id: "p_1766649001009_i9", name: "Dimas", emoji: "🐻", color: "#C84B31" },
        { id: "p_1766649001010_j0", name: "Lina", emoji: "🐰", color: "#4F46E5", customBadgeKey: "boba" },
      ],
      items: [
        { id: "i_1766649002001", name: "Paket Keroyokan", price: 250000, quantity: 1 },
        { id: "i_1766649002002", name: "Minuman Unik", price: 12345, quantity: 3 },
        { id: "i_1766649002003", name: "Item Belum Dibagi", price: 15500, quantity: 1 },
        { id: "i_1766649002004", name: "Snack Akhir", price: 42000, quantity: 2 },
      ],
      tethers: [
        {
          itemId: "i_1766649002001",
          participantIds: [
            "p_1766649001001_a1",
            "p_1766649001002_b2",
            "p_1766649001003_c3",
            "p_1766649001004_d4",
            "p_1766649001005_e5",
            "p_1766649001006_f6",
            "p_1766649001007_g7",
            "p_1766649001008_h8",
            "p_1766649001009_i9",
            "p_1766649001010_j0",
          ],
        },
        {
          itemId: "i_1766649002002",
          participantIds: ["p_1766649001002_b2", "p_1766649001010_j0"],
        },
        {
          itemId: "i_1766649002004",
          participantIds: ["p_1766649001001_a1", "p_1766649001009_i9"],
        },
      ],
      tax: 31234,
      serviceCharge: 15000,
      discount: 10000,
      otherFees: 5500,
      payerId: null,
      paymentNote: "Mandiri 1320012345678 a.n. Siti",
      settledParticipantIds: ["p_1766649001002_b2", "p_1766649001010_j0"],
    };

    const decoded = decodeShareHash(encodeShareHash(complex));
    expect(decoded).not.toBeNull();
    expect(decoded?.participants).toHaveLength(10);
    expect(decoded?.participants[1].emoji).toBe("🦚");
    expect(decoded?.participants[1].color).toBe("#123456");
    expect(decoded?.participants[0].customBadgeKey).toBe("ultah");
    expect(decoded?.participants[9].customBadgeKey).toBe("boba");
    expect(decoded?.items[1].price).toBe(12345);
    expect(decoded?.items[1].quantity).toBe(3);
    expect(decoded?.items[2].price).toBe(15500);
    expect(decoded?.tethers).toHaveLength(3);
    expect(decoded?.payerId).toBeNull();
    expect(decoded?.settledParticipantIds).toEqual(["p2", "p10"]);

    const origSplit = calculateSplit(complex);
    const decodedSplit = calculateSplit(decoded!);
    expect(decodedSplit.totalReceiptCost).toBe(origSplit.totalReceiptCost);
    expect(decodedSplit.unassignedItemCount).toBe(origSplit.unassignedItemCount);
    complex.participants.forEach((p, idx) => {
      const dp = decoded!.participants[idx];
      expect(decodedSplit.individualTotals[dp.id]).toBe(origSplit.individualTotals[p.id]);
    });
  });

  it("drastically lowers QR version compared to legacy LZString V2 on a 6-person 10-item bill", () => {
    const bigBill: BillSession = {
      id: "bill_big",
      billName: "Haidilao Gandaria City",
      createdAt: "2026-12-25T00:00:00.000Z",
      updatedAt: "2026-12-25T00:00:00.000Z",
      participants: [
        { id: "p_1766649001001_a1", name: "Siti", emoji: "🦊", color: "#E85D3F" },
        { id: "p_1766649001002_b2", name: "Budi", emoji: "🐼", color: "#2E8B67" },
        { id: "p_1766649001003_c3", name: "Tejo", emoji: "🐨", color: "#3B7DDD" },
        { id: "p_1766649001004_d4", name: "Rina", emoji: "🐱", color: "#CC8B18" },
        { id: "p_1766649001005_e5", name: "Agus", emoji: "🐶", color: "#8F56B8" },
        { id: "p_1766649001006_f6", name: "Dewi", emoji: "🐸", color: "#D45B7A" },
      ],
      items: [
        { id: "i_1766649002001", name: "Kuah Mala & Tomat", price: 145000, quantity: 1 },
        { id: "i_1766649002002", name: "US Shortplate Beef", price: 118000, quantity: 2 },
        { id: "i_1766649002003", name: "Pasta Udang", price: 89000, quantity: 1 },
        { id: "i_1766649002004", name: "Babi Samcan Slice", price: 105000, quantity: 1 },
        { id: "i_1766649002005", name: "Jamur Enoki", price: 32000, quantity: 2 },
        { id: "i_1766649002006", name: "Tahu Kulit Kering", price: 28000, quantity: 2 },
        { id: "i_1766649002007", name: "Mie Tarik Kungfu", price: 35000, quantity: 2 },
        { id: "i_1766649002008", name: "Saus Bar & Buah", price: 35000, quantity: 6 },
        { id: "i_1766649002009", name: "Es Teh Manis", price: 18000, quantity: 4 },
        { id: "i_1766649002010", name: "Lemon Tea", price: 22000, quantity: 2 },
      ],
      tethers: [
        { itemId: "i_1766649002001", participantIds: ["p_1766649001001_a1","p_1766649001002_b2","p_1766649001003_c3","p_1766649001004_d4","p_1766649001005_e5","p_1766649001006_f6"] },
        { itemId: "i_1766649002002", participantIds: ["p_1766649001001_a1","p_1766649001002_b2","p_1766649001003_c3","p_1766649001004_d4"] },
        { itemId: "i_1766649002003", participantIds: ["p_1766649001001_a1","p_1766649001004_d4","p_1766649001006_f6"] },
        { itemId: "i_1766649002004", participantIds: ["p_1766649001002_b2","p_1766649001003_c3","p_1766649001005_e5"] },
        { itemId: "i_1766649002005", participantIds: ["p_1766649001001_a1","p_1766649001002_b2","p_1766649001003_c3","p_1766649001004_d4","p_1766649001005_e5","p_1766649001006_f6"] },
        { itemId: "i_1766649002006", participantIds: ["p_1766649001001_a1","p_1766649001002_b2","p_1766649001003_c3","p_1766649001004_d4","p_1766649001005_e5","p_1766649001006_f6"] },
        { itemId: "i_1766649002007", participantIds: ["p_1766649001001_a1","p_1766649001005_e5"] },
        { itemId: "i_1766649002008", participantIds: ["p_1766649001001_a1","p_1766649001002_b2","p_1766649001003_c3","p_1766649001004_d4","p_1766649001005_e5","p_1766649001006_f6"] },
        { itemId: "i_1766649002009", participantIds: ["p_1766649001001_a1","p_1766649001002_b2","p_1766649001003_c3","p_1766649001005_e5"] },
        { itemId: "i_1766649002010", participantIds: ["p_1766649001004_d4","p_1766649001006_f6"] },
      ],
      tax: 103000,
      serviceCharge: 51500,
      discount: 0,
      otherFees: 0,
      payerId: "p_1766649001001_a1",
      paymentNote: "BCA 1234-5678-90 a.n. Siti",
    };

    const origin = "https://urunan-git-feat-krum-overhaul-ric9devs-projects.vercel.app";
    const legacyUrl = `${origin}/app#share=${LZString.compressToEncodedURIComponent(
      JSON.stringify(packBillForShare(bigBill))
    )}`;
    const newUrl = `${origin}/${encodeShareHash(bigBill)}`;

    const legacyQr = QRCode.create(legacyUrl, { errorCorrectionLevel: "M" });
    const newQr = QRCode.create(newUrl, { errorCorrectionLevel: "L" });

    expect(newQr.version).toBeLessThanOrEqual(13);
    expect(legacyQr.version - newQr.version).toBeGreaterThanOrEqual(10);
  });

  it("round-trips path-based /s/:code helpers and emits /s/<CODE> in buildShareUrl", () => {
    const code = encodeShareCode(SAMPLE_BILL);
    expect(/^[0-9A-Z]+$/.test(code)).toBe(true);

    const url = buildShareUrl(SAMPLE_BILL);
    expect(url).toBe(`${window.location.origin}/s/${code}`);
    expect(extractShareCodeFromPath(`/s/${code.toLowerCase()}`)).toBe(code);
    expect(extractShareCodeFromPath(`/s/${code}/`)).toBe(code);
    expect(extractShareCodeFromPath("/app")).toBeNull();
    expect(extractShareCodeFromPath("/s/bad-code!")).toBeNull();

    const decoded = decodeShareCode(code);
    expect(decoded?.billName).toBe("Ramen Senopati");
    expect(decoded?.paymentNote).toBe("GoPay 0812-3456-7890");
    expect(decodeShareCode("bad!")).toBeNull();
  });
});
