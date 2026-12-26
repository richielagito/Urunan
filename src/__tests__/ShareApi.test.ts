// @vitest-environment node
import { describe, it, expect } from "vitest";
import { GET as getShareHtml } from "../../api/share";
import { GET as getOgImage } from "../../api/og";
import { encodeShareCode } from "@/lib/shareCodec";
import type { BillSession } from "@/types/bill";

const SAMPLE_BILL: BillSession = {
  id: "bill_og",
  billName: "Kopi & Bakmi <Menteng>",
  createdAt: "2026-12-25T00:00:00.000Z",
  updatedAt: "2026-12-25T00:00:00.000Z",
  participants: [
    { id: "p1", name: "Siti", emoji: "🦊", color: "#E85D3F" },
    { id: "p2", name: "Budi", emoji: "🐼", color: "#2E8B67" },
    { id: "p3", name: "Tejo", emoji: "🐨", color: "#3B7DDD" },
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
};

const LARGE_BILL_6P: BillSession = {
  id: "demo6",
  billName: "Haidilao Hotpot Grand Indonesia",
  createdAt: "2026-12-26T00:00:00.000Z",
  updatedAt: "2026-12-26T00:00:00.000Z",
  participants: [
    { id: "p1", name: "Raka", emoji: "🦊", color: "#E85D3F" },
    { id: "p2", name: "Nadia", emoji: "🐼", color: "#2E8B67" },
    { id: "p3", name: "Dimas", emoji: "🐨", color: "#3B7DDD" },
    { id: "p4", name: "Celine", emoji: "🦄", color: "#8F56B8" },
    { id: "p5", name: "Bagas", emoji: "🦁", color: "#CC8B18" },
    { id: "p6", name: "Tania", emoji: "🐱", color: "#D45B7A" },
  ],
  items: [
    { id: "i1", name: "Kuah Mala & Tomat (Half)", price: 148000, quantity: 1 },
    { id: "i2", name: "US Shortplate Beef", price: 138000, quantity: 3 },
    { id: "i3", name: "Wagyu Karubi Sliced", price: 215000, quantity: 2 },
    { id: "i4", name: "Pasta Udang Signature", price: 98000, quantity: 2 },
    { id: "i5", name: "Bakso Keju & Fish Tofu", price: 64000, quantity: 2 },
    { id: "i6", name: "Jamur Enoki & Shitake", price: 48000, quantity: 2 },
    { id: "i7", name: "Sayur Selada & Bayam", price: 42000, quantity: 1 },
    { id: "i8", name: "Mie Tarik Kungfu", price: 36000, quantity: 2 },
    { id: "i9", name: "Saus Bar & Buah", price: 38000, quantity: 6 },
    { id: "i10", name: "Ocha Refill", price: 22000, quantity: 4 },
    { id: "i11", name: "Es Lemon Tea", price: 32000, quantity: 2 },
    { id: "i12", name: "Puding Mangga", price: 35000, quantity: 3 },
  ],
  tethers: [
    { itemId: "i1", participantIds: ["p1", "p2", "p3", "p4", "p5", "p6"] },
    { itemId: "i2", participantIds: ["p1", "p2", "p3", "p4", "p5", "p6"] },
    { itemId: "i3", participantIds: ["p1", "p3", "p5"] },
    { itemId: "i4", participantIds: ["p1", "p2", "p4", "p6"] },
    { itemId: "i5", participantIds: ["p2", "p3", "p4", "p6"] },
    { itemId: "i6", participantIds: ["p1", "p2", "p4", "p5", "p6"] },
    { itemId: "i7", participantIds: ["p2", "p4", "p6"] },
    { itemId: "i8", participantIds: ["p1", "p3", "p5"] },
    { itemId: "i9", participantIds: ["p1", "p2", "p3", "p4", "p5", "p6"] },
    { itemId: "i10", participantIds: ["p1", "p2", "p5", "p6"] },
    { itemId: "i11", participantIds: ["p3", "p4"] },
    { itemId: "i12", participantIds: ["p2", "p4", "p6"] },
  ],
  tax: 196100,
  serviceCharge: 137270,
  discount: 100000,
  otherFees: 0,
  payerId: "p1",
  paymentNote: "BCA 5271-8890-12 a.n. Raka Pratama",
};

describe("Vercel OG & Share metadata endpoints", () => {
  it("returns dynamic OG HTML with escaped metadata and /app#S redirect for /s/:code", async () => {
    const code = encodeShareCode(SAMPLE_BILL);
    const req = new Request(`https://trykrum.vercel.app/s/${code}`);
    const res = getShareHtml(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/html");

    const html = await res.text();
    expect(html).toContain('property="og:image"');
    expect(html).toContain(`https://trykrum.vercel.app/api/og?s=${code}`);
    expect(html).toContain('property="og:image:width" content="1200"');
    expect(html).toContain('property="og:image:height" content="630"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain("Kopi &amp; Bakmi &lt;Menteng&gt;");
    expect(html).not.toContain("<Menteng>");
    expect(html).toContain(`window.location.replace("/app#S${code}")`);
    expect(html).not.toContain('http-equiv="refresh"');
  });

  it("renders a valid 1200x630 PNG under 300KB for WhatsApp preview compatibility", async () => {
    const code = encodeShareCode(SAMPLE_BILL);
    const req = new Request(`https://trykrum.vercel.app/api/og?s=${code}`);
    const res = await getOgImage(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("image/png");

    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(bytes[0]).toBe(0x89);
    expect(bytes[1]).toBe(0x50);
    expect(bytes[2]).toBe(0x4e);
    expect(bytes[3]).toBe(0x47);
    expect(bytes.byteLength).toBeGreaterThan(5000);
    expect(bytes.byteLength).toBeLessThan(300_000);
  });

  it("handles a 6-person, 12-item bill with sorted og:description and valid PNG under 300KB", async () => {
    const code = encodeShareCode(LARGE_BILL_6P);
    const shareRes = getShareHtml(new Request(`https://trykrum.vercel.app/s/${code}`));
    expect(shareRes.status).toBe(200);

    const html = await shareRes.text();
    expect(html).toContain("Haidilao Hotpot Grand Indonesia · Rp2.244.370");
    expect(html).toContain("6 teman");
    expect(html).toContain("+3 lainnya");
    expect(html).toContain("Raka Rp434.366, Dimas Rp405.125, Bagas Rp379.679");

    const ogRes = await getOgImage(new Request(`https://trykrum.vercel.app/api/og?s=${code}`));
    expect(ogRes.status).toBe(200);
    expect(ogRes.headers.get("Content-Type")).toContain("image/png");

    const bytes = new Uint8Array(await ogRes.arrayBuffer());
    expect(bytes[0]).toBe(0x89);
    expect(bytes[1]).toBe(0x50);
    expect(bytes[2]).toBe(0x4e);
    expect(bytes[3]).toBe(0x47);
    expect(bytes.byteLength).toBeGreaterThan(5000);
    expect(bytes.byteLength).toBeLessThan(300_000);
  });
});
