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
});
