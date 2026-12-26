import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import "@/lib/i18n";
import WorkspacePage from "@/pages/WorkspacePage";
import ShareRecapCard from "@/components/ShareRecapCard";
import RecapTab from "@/components/RecapTab";
import ShareDialog from "@/components/ShareDialog";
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
    const promoTitle = screen.getByText(/Mau split bill bareng teman\?/i);
    expect(promoTitle).toBeInTheDocument();
    expect(promoTitle.closest(".krum-card")).toBeNull();
    expect(window.localStorage.getItem("krum_has_visited")).toBeNull();

    const cta = screen.getByRole("button", { name: /Cobain\s*krum\s*Gratis/i });
    const promoRow = promoTitle.parentElement?.parentElement;
    expect(promoRow).not.toBeNull();
    expect(promoRow).toContainElement(cta);

    fireEvent.click(cta);

    expect(window.location.hash).toBe("");
    expect(screen.queryByText(/Link Share • Baca Saja/i)).not.toBeInTheDocument();
  });

  it("renders official bank SVG logo images and falls back to icon for non-bank notes", () => {
    const cases: Array<{ note: string; alt: string | null; file: string | null }> = [
      { note: "BCA 1234-5678-90 a.n. Siti", alt: "BCA", file: "bca.svg" },
      { note: "Mandiri 1320012345678", alt: "Mandiri", file: "mandiri.svg" },
      { note: "GoPay 0812-3456-7890", alt: "GoPay", file: "gopay.svg" },
      { note: "Cash di kasir", alt: null, file: null },
    ];

    for (const { note, alt, file } of cases) {
      const bill: BillSession = { ...SHARED_BILL, paymentNote: note };
      const { container, unmount } = render(
        <ShareRecapCard bill={bill} split={calculateSplit(bill)} />
      );

      if (alt && file) {
        const img = screen.getByRole("img", { name: alt });
        expect(img.getAttribute("src")).toContain(file);
      } else {
        expect(container.querySelector("img")).toBeNull();
      }
      unmount();
    }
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

  it("shows Disalin (never OK), renders Bagikan Tagihan and Unduh Gambar, and removes Salin Teks WhatsApp", async () => {
    const onCopyLink = vi.fn();
    const onShareBill = vi.fn();
    const onDownloadImage = vi.fn();
    const { unmount } = render(
      <RecapTab
        bill={SHARED_BILL}
        split={calculateSplit(SHARED_BILL)}
        isDownloadingImage={false}
        onShareBill={onShareBill}
        onDownloadImage={onDownloadImage}
        onCopyLink={onCopyLink}
        onOpenQrDialog={vi.fn()}
        onCopyPayment={vi.fn()}
        onToggleParticipantSettled={vi.fn()}
      />
    );

    expect(screen.queryByRole("button", { name: /Salin Teks WhatsApp/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Bagikan Tagihan/i }));
    expect(onShareBill).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: /Unduh Gambar/i }));
    expect(onDownloadImage).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Salin Link/i }));
    expect(onCopyLink).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Disalin")).toBeInTheDocument();
    expect(screen.queryByText("OK")).not.toBeInTheDocument();
    unmount();

    const origShowModal = HTMLDialogElement.prototype.showModal;
    const origClose = HTMLDialogElement.prototype.close;
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
    };

    try {
      const onDialogCopy = vi.fn();
      const onDialogShare = vi.fn();
      const onDialogDownload = vi.fn();
      render(
        <ShareDialog
          open
          shareUrl="https://trykrum.vercel.app/s/123ABC"
          isDownloadingImage={false}
          onClose={vi.fn()}
          onCopyLink={onDialogCopy}
          onShareBill={onDialogShare}
          onDownloadImage={onDialogDownload}
        />
      );

      const qrImg = await screen.findByAltText("Krum Share QR Code");
      expect(qrImg.getAttribute("src")).toContain("data:image/svg+xml");

      expect(screen.queryByRole("button", { name: /Salin Teks WhatsApp/i })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: /Bagikan Tagihan/i }));
      expect(onDialogShare).toHaveBeenCalledTimes(1);
      fireEvent.click(screen.getByRole("button", { name: /Unduh Gambar/i }));
      expect(onDialogDownload).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByRole("button", { name: /Salin Link/i }));
      expect(onDialogCopy).toHaveBeenCalledTimes(1);
      expect(screen.getByText("Disalin")).toBeInTheDocument();
      expect(screen.queryByText("OK")).not.toBeInTheDocument();
    } finally {
      HTMLDialogElement.prototype.showModal = origShowModal;
      HTMLDialogElement.prototype.close = origClose;
    }
  });

  it("reads bill directly from /s/:code path and renders custom bank name in PaymentInfoCard", () => {
    const customBill: BillSession = {
      ...SHARED_BILL,
      paymentNote: "Bank Mega 1234-5678-90 a.n. Siti",
    };
    const shareHash = encodeShareHash(customBill);
    window.history.replaceState(null, "", `/s/${shareHash.slice(2)}`);

    render(
      <MemoryRouter initialEntries={[`/s/${shareHash.slice(2)}`]}>
        <WorkspacePage />
      </MemoryRouter>
    );

    expect(screen.getByText("Makan Malam Kemang")).toBeInTheDocument();
    expect(screen.getByText("Bank Mega")).toBeInTheDocument();
    expect(screen.getByText("1234-5678-90")).toBeInTheDocument();
  });
});
