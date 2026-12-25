import { describe, it, expect } from "vitest";
import LZString from "lz-string";
import { encodeShareHash, decodeShareHash, packBillForShare } from "@/lib/shareCodec";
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
  it("round-trips Krum v2 compact share hash with payer & payment note", () => {
    const hash = encodeShareHash(SAMPLE_BILL);
    expect(hash.startsWith("#share=")).toBe(true);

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
  });

  it("round-trips optional customBadgeKey and omits 5th element when unset", () => {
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
});
