import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import "@/lib/i18n";
import WorkspacePage from "@/pages/WorkspacePage";
import ShareRecapCard from "@/components/ShareRecapCard";
import { encodeShareHash } from "@/lib/shareCodec";
import { calculateSplit } from "@/lib/splitMath";
import type { BillSession } from "@/types/bill";

const SHARED_BILL: BillSession = {
  id: "shared_test",
  billName: "Makan Malam Kemang",
  createdAt: "2026-12-25T00:00:00.000Z",
  updatedAt: "2026-12-25T00:00:00.000Z",
  participants: [
    { id: "p1", name: "Siti", emoji: "🦊", color: "#E85D3F" },
    { id: "p2", name: "Budi", emoji: "🐼", color: "#2E8B67" },
  ],
  items: [{ id: "i1", name: "Sate Taichan", price: 50000, quantity: 2 }],
  tethers: [{ itemId: "i1", participantIds: ["p1", "p2"] }],
  tax: 10000,
  serviceCharge: 0,
  discount: 0,
  otherFees: 0,
  payerId: "p1",
  paymentNote: "BCA 1234-5678-90 a.n. Siti",
};

describe("ReadOnlyShareView & ShareRecapCard static export", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", `/app${encodeShareHash(SHARED_BILL)}`);
  });

  it("renders concise promo card without read-only badge pill and exits cleanly", () => {
    render(
      <MemoryRouter initialEntries={["/app"]}>
        <WorkspacePage />
      </MemoryRouter>
    );

    expect(screen.queryByText(/Duplikat & Edit/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Duplicate & Edit/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Link Share • Baca Saja/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Read-Only/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/2 teman · 1 menu/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/3 teman · 3 menu/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/split tanpa drama/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Dibuat dengan/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Mau split bill bareng teman\?/i)
    ).toBeInTheDocument();
    expect(window.localStorage.getItem("krum_has_visited")).toBeNull();

    const cta = screen.getByRole("button", { name: /Cobain\s*krum\s*Gratis/i });
    fireEvent.click(cta);

    expect(window.location.hash).toBe("");
    expect(screen.queryByText(/Link Share • Baca Saja/i)).not.toBeInTheDocument();
  });

  it("copies only the rekening digits when clicking Salin on ShareRecapCard", () => {
    const onCopyPayment = vi.fn();
    render(
      <ShareRecapCard
        bill={SHARED_BILL}
        split={calculateSplit(SHARED_BILL)}
        onCopyPayment={onCopyPayment}
      />
    );

    expect(screen.queryByText(/teman · .* menu/i)).not.toBeInTheDocument();
    const copyBtn = screen.getByRole("button", { name: /Salin nomor rekening/i });
    fireEvent.click(copyBtn);

    expect(onCopyPayment).toHaveBeenCalledTimes(1);
    expect(onCopyPayment).toHaveBeenCalledWith("1234567890", true);
  });

  it("omits the copy payment button and renders trimmed watermark when isStaticExport is true", () => {
    render(
      <ShareRecapCard
        bill={SHARED_BILL}
        split={calculateSplit(SHARED_BILL)}
        showBrandHeader
        showWatermark
        isStaticExport
      />
    );

    expect(
      screen.queryByRole("button", { name: /Salin nomor rekening|Salin Info Transfer|Copy account number|Copy Payment Info/i })
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Dibuat dengan/i)).toBeInTheDocument();
    expect(screen.queryByText(/split tanpa drama/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/teman · .* menu/i)).not.toBeInTheDocument();
  });
});
