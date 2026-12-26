import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@/lib/i18n";
import { setAppLanguage } from "@/lib/i18n";
import ReceiptScanner from "@/components/ReceiptScanner";

vi.mock("canvas-confetti", () => ({ default: vi.fn() }));

const mockParseReceiptWithGemini = vi.fn();
vi.mock("@/lib/gemini", () => ({
  parseReceiptWithGemini: (...args: unknown[]) => mockParseReceiptWithGemini(...args),
}));

describe("ReceiptScanner modal loading UI", () => {
  const origShowModal = HTMLDialogElement.prototype.showModal;
  const origClose = HTMLDialogElement.prototype.close;
  const origCreateObjectURL = URL.createObjectURL;
  const origRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    window.localStorage.clear();
    setAppLanguage("id");
    mockParseReceiptWithGemini.mockReset();

    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
    };
    URL.createObjectURL = vi.fn(() => "blob:mock-receipt");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    HTMLDialogElement.prototype.showModal = origShowModal;
    HTMLDialogElement.prototype.close = origClose;
    URL.createObjectURL = origCreateObjectURL;
    URL.revokeObjectURL = origRevokeObjectURL;
  });

  it("keeps the compact Scan button in place and opens a native modal dialog while scanning", async () => {
    let resolveScan!: (value: unknown) => void;
    mockParseReceiptWithGemini.mockImplementation(
      () => new Promise((resolve) => { resolveScan = resolve; })
    );

    const onParsedItems = vi.fn();
    render(
      <ReceiptScanner
        compact
        geminiApiKey="test-key"
        billName=""
        onRequireSettings={vi.fn()}
        onParsedItems={onParsedItems}
        onTaxDetected={vi.fn()}
        onServiceDetected={vi.fn()}
        onDiscountDetected={vi.fn()}
        onOtherFeesDetected={vi.fn()}
        onBillNameDetected={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/Pilih foto struk/i);
    const file = new File(["img"], "struk.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });

    // Compact button stays visible and never expands inline
    expect(screen.getByText("Scan")).toBeInTheDocument();

    const dialog = document.querySelector("dialog.krum-dialog") as HTMLDialogElement;
    expect(dialog).not.toBeNull();
    expect(dialog).toHaveAttribute("open");
    expect(dialog).not.toHaveAttribute("role");
    expect(dialog).not.toHaveAttribute("aria-modal");
    expect(screen.getByText("Memindai Struk")).toBeInTheDocument();
    expect(screen.getByAltText("Receipt preview")).toHaveAttribute("src", "blob:mock-receipt");

    resolveScan({ items: [], tax: 0, serviceCharge: 0, discount: 0, otherFees: [], billName: "" });

    await waitFor(() => {
      expect(dialog).not.toHaveAttribute("open");
    });
  });

  it("shows scan errors inside the modal dialog and dismisses cleanly", async () => {
    mockParseReceiptWithGemini.mockRejectedValue(new Error("API quota exceeded"));

    render(
      <ReceiptScanner
        compact
        geminiApiKey="test-key"
        billName=""
        onRequireSettings={vi.fn()}
        onParsedItems={vi.fn()}
        onTaxDetected={vi.fn()}
        onServiceDetected={vi.fn()}
        onDiscountDetected={vi.fn()}
        onOtherFeesDetected={vi.fn()}
        onBillNameDetected={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/Pilih foto struk/i);
    const file = new File(["img"], "struk.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText("Gagal Memindai Struk")).toBeInTheDocument();
    expect(screen.getByText("API quota exceeded")).toBeInTheDocument();

    const dialog = document.querySelector("dialog.krum-dialog") as HTMLDialogElement;
    expect(dialog).toHaveAttribute("open");

    fireEvent.click(screen.getByRole("button", { name: /Tutup dialog/i }));
    await waitFor(() => {
      expect(dialog).not.toHaveAttribute("open");
    });
  });
});
