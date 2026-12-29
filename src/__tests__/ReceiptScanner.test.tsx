import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import "@/lib/i18n";
import { setAppLanguage } from "@/lib/i18n";
import ReceiptScanner from "@/components/ReceiptScanner";

vi.mock("canvas-confetti", () => ({ default: vi.fn() }));

const mockParseReceiptWithGemini = vi.fn();
vi.mock("@/lib/gemini", () => ({
  parseReceiptWithGemini: (...args: unknown[]) => mockParseReceiptWithGemini(...args),
}));

function renderMorphCard(onNotify = vi.fn(), onParsedItems = vi.fn()) {
  return render(
    <ReceiptScanner
      geminiApiKey="test-key"
      billName=""
      onRequireSettings={vi.fn()}
      onParsedItems={onParsedItems}
      onTaxDetected={vi.fn()}
      onServiceDetected={vi.fn()}
      onDiscountDetected={vi.fn()}
      onOtherFeesDetected={vi.fn()}
      onBillNameDetected={vi.fn()}
      onNotify={onNotify}
      renderIdle={(scanTrigger) => (
        <form aria-label="Tambah Item Form">
          <div>
            <h3>Tambah Item</h3>
            {scanTrigger}
          </div>
          <input aria-label="Nama item" type="text" placeholder="Nama item" />
        </form>
      )}
    />
  );
}

describe("ReceiptScanner morphing Tambah Item card", () => {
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
    vi.useRealTimers();
    URL.createObjectURL = origCreateObjectURL;
    URL.revokeObjectURL = origRevokeObjectURL;
  });

  it("morphs the whole card into scanning, then success, then returns back to the idle form", async () => {
    let resolveScan!: (value: unknown) => void;
    mockParseReceiptWithGemini.mockImplementation(
      () => new Promise((resolve) => { resolveScan = resolve; })
    );

    const onNotify = vi.fn();
    const onParsedItems = vi.fn();
    renderMorphCard(onNotify, onParsedItems);

    const card = document.querySelector(".krum-add-item-card") as HTMLElement;
    expect(card).toHaveAttribute("data-scan-status", "idle");
    expect(screen.getByLabelText("Nama item")).toBeInTheDocument();

    const input = screen.getByLabelText(/Pilih foto struk/i);
    const file = new File(["img"], "struk.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });

    // No dialog or detached toast
    expect(document.querySelector("dialog")).toBeNull();
    expect(document.querySelector(".krum-scan-toast")).toBeNull();

    // Whole card morphed into streamlined scanning state
    expect(card).toHaveAttribute("data-scan-status", "scanning");
    expect(screen.queryByLabelText("Nama item")).not.toBeInTheDocument();
    expect(card.querySelector(".krum-scan-dot")).toBeNull();
    expect(card.querySelector(".krum-scan-card-beam")).not.toBeNull();
    expect(card.querySelector(".krum-scan-card-beam-line")).not.toBeNull();
    expect(card.querySelector(".krum-scan-stage-in")?.textContent).toContain("Memproses foto...");
    expect(screen.queryByText("Memindai struk…")).not.toBeInTheDocument();
    expect(screen.queryByText("Kamu tetap bisa lanjut edit")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Batalkan pemindaian" })).toBeInTheDocument();
    expect(screen.getByAltText("Receipt preview")).toHaveAttribute("src", "blob:mock-receipt");

    vi.useFakeTimers();
    await act(async () => {
      resolveScan({
        items: [{ name: "Bakmi Ayam", price: 35000, quantity: 1 }],
        tax: 0,
        serviceCharge: 0,
        discount: 0,
        otherFees: [],
        billName: "",
      });
    });

    expect(card).toHaveAttribute("data-scan-status", "success");
    expect(screen.getByText("Struk Berhasil Dibaca")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tambah item" })).not.toBeInTheDocument();
    expect(onParsedItems).toHaveBeenCalledTimes(1);
    expect(onNotify).not.toHaveBeenCalled();

    // Auto-returns smoothly to idle after 1800ms
    act(() => {
      vi.advanceTimersByTime(1850);
    });

    expect(card).toHaveAttribute("data-scan-status", "idle");
    expect(screen.getByLabelText("Nama item")).toBeInTheDocument();
  });

  it("cancels an in-flight scan via AbortSignal and returns card cleanly to idle", async () => {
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
    renderMorphCard(onNotify);

    const card = document.querySelector(".krum-add-item-card") as HTMLElement;
    const input = screen.getByLabelText(/Pilih foto struk/i);
    fireEvent.change(input, {
      target: { files: [new File(["img"], "struk.jpg", { type: "image/jpeg" })] },
    });

    const cancelBtn = await screen.findByRole("button", { name: "Batalkan pemindaian" });
    expect(card).toHaveAttribute("data-scan-status", "scanning");
    expect(capturedSignal?.aborted).toBe(false);

    fireEvent.click(cancelBtn);

    await waitFor(() => {
      expect(capturedSignal?.aborted).toBe(true);
      expect(card).toHaveAttribute("data-scan-status", "idle");
      expect(screen.getByLabelText("Nama item")).toBeInTheDocument();
    });
    expect(screen.queryByText("Gagal Memindai Struk")).not.toBeInTheDocument();
    expect(onNotify).toHaveBeenCalledWith("Pemindaian struk dibatalkan.");
  });

  it("shows errors inside the card with Coba Lagi and Kembali actions", async () => {
    mockParseReceiptWithGemini.mockRejectedValue(new Error("API quota exceeded"));

    renderMorphCard();

    const card = document.querySelector(".krum-add-item-card") as HTMLElement;
    const input = screen.getByLabelText(/Pilih foto struk/i);
    fireEvent.change(input, {
      target: { files: [new File(["img"], "struk.jpg", { type: "image/jpeg" })] },
    });

    expect(await screen.findByText("Gagal Memindai Struk")).toBeInTheDocument();
    expect(card).toHaveAttribute("data-scan-status", "error");
    expect(card.textContent).toContain("API quota exceeded");
    expect(screen.getByRole("button", { name: "Coba Lagi" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Kembali" }));
    await waitFor(() => {
      expect(card).toHaveAttribute("data-scan-status", "idle");
      expect(screen.getByLabelText("Nama item")).toBeInTheDocument();
    });
  });

  it("opens settings and notifies immediately when clicking Scan without an API key", () => {
    const onRequireSettings = vi.fn();
    const onNotify = vi.fn();
    render(
      <ReceiptScanner
        geminiApiKey=""
        billName=""
        onRequireSettings={onRequireSettings}
        onParsedItems={vi.fn()}
        onTaxDetected={vi.fn()}
        onServiceDetected={vi.fn()}
        onDiscountDetected={vi.fn()}
        onOtherFeesDetected={vi.fn()}
        onBillNameDetected={vi.fn()}
        onNotify={onNotify}
      />
    );

    const fileInput = screen.getByLabelText(/Pilih foto struk/i) as HTMLInputElement;
    const clickSpy = vi.spyOn(fileInput, "click");

    fireEvent.click(screen.getByRole("button", { name: "Scan" }));

    expect(onRequireSettings).toHaveBeenCalledTimes(1);
    expect(onNotify).toHaveBeenCalledWith(
      "Masukkan API Key Google AI Studio di Pengaturan terlebih dahulu."
    );
    expect(clickSpy).not.toHaveBeenCalled();
  });
});
