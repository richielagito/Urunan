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

describe("ReceiptScanner non-blocking toast UI", () => {
  const origCreateObjectURL = URL.createObjectURL;
  const origRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    window.localStorage.clear();
    setAppLanguage("id");
    mockParseReceiptWithGemini.mockReset();

    URL.createObjectURL = vi.fn(() => "blob:mock-receipt");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    URL.createObjectURL = origCreateObjectURL;
    URL.revokeObjectURL = origRevokeObjectURL;
  });

  it("shows a non-blocking popover toast without rendering a modal dialog and updates compact trigger", async () => {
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

    // No blocking dialog anywhere
    expect(document.querySelector("dialog")).toBeNull();

    // Compact trigger remains in place with busy state
    const busyLabel = screen.getByText("Memindai...").closest("label");
    expect(busyLabel).toHaveAttribute("aria-busy", "true");

    // Non-blocking toast renders in portal region with manual popover
    const region = screen.getByRole("region", { name: "Status pemindaian struk" });
    expect(region).toBeInTheDocument();
    const toast = region.querySelector(".krum-scan-toast");
    expect(toast).not.toBeNull();
    expect(toast).toHaveAttribute("popover", "manual");
    expect(screen.getByText("Memindai struk…")).toBeInTheDocument();
    expect(screen.getByText("Kamu tetap bisa lanjut edit")).toBeInTheDocument();
    expect(screen.getByAltText("Receipt preview")).toHaveAttribute("src", "blob:mock-receipt");

    resolveScan({
      items: [{ name: "Bakmi Ayam", price: 35000, quantity: 1 }],
      tax: 0,
      serviceCharge: 0,
      discount: 0,
      otherFees: [],
      billName: "",
    });

    expect(await screen.findByText("Struk Berhasil Dibaca")).toBeInTheDocument();
    expect(onParsedItems).toHaveBeenCalledTimes(1);
    expect(document.querySelector("dialog")).toBeNull();
  });

  it("cancels an in-flight scan via AbortSignal without showing an error toast", async () => {
    let capturedSignal: AbortSignal | undefined;
    mockParseReceiptWithGemini.mockImplementation(
      (_file: File, _key: string, signal?: AbortSignal) =>
        new Promise((_resolve, reject) => {
          capturedSignal = signal;
          signal?.addEventListener("abort", () => {
            reject(new DOMException("Scan cancelled", "AbortError"));
          });
        })
    );

    const onNotify = vi.fn();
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
        onNotify={onNotify}
      />
    );

    const input = screen.getByLabelText(/Pilih foto struk/i);
    const file = new File(["img"], "struk.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText("Memindai struk…")).toBeInTheDocument();
    expect(capturedSignal).toBeDefined();
    expect(capturedSignal?.aborted).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Batalkan pemindaian" }));

    await waitFor(() => {
      expect(capturedSignal?.aborted).toBe(true);
      expect(screen.queryByText("Memindai struk…")).not.toBeInTheDocument();
      expect(screen.queryByText("Gagal Memindai Struk")).not.toBeInTheDocument();
    });
    expect(onNotify).toHaveBeenCalledWith("Pemindaian struk dibatalkan.");
    expect(screen.getByText("Scan")).toBeInTheDocument();
  });

  it("shows scan errors in the non-blocking toast and dismisses cleanly", async () => {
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

    expect(document.querySelector("dialog")).toBeNull();
    expect(await screen.findByText("Gagal Memindai Struk")).toBeInTheDocument();
    const toast = document.querySelector(".krum-scan-toast");
    expect(toast?.textContent).toContain("API quota exceeded");

    fireEvent.click(screen.getByRole("button", { name: "Tutup notifikasi" }));
    await waitFor(() => {
      expect(screen.queryByText("Gagal Memindai Struk")).not.toBeInTheDocument();
    });
  });
});
