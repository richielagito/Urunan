import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import "@/lib/i18n";
import { setAppLanguage } from "@/lib/i18n";
import CrewTab from "@/components/CrewTab";
import RecapTab from "@/components/RecapTab";
import TopWorkspaceBar from "@/components/TopWorkspaceBar";
import WorkspacePage from "@/pages/WorkspacePage";
import { calculateSplit } from "@/lib/splitMath";
import type { BillSession } from "@/types/bill";

const EMPTY_BILL: BillSession = {
  id: "b_empty",
  billName: "",
  createdAt: "2026-12-29T00:00:00.000Z",
  updatedAt: "2026-12-29T00:00:00.000Z",
  participants: [],
  items: [],
  tethers: [],
  tax: 0,
  serviceCharge: 0,
  discount: 0,
  otherFees: 0,
  payerId: null,
  paymentNote: "",
};

const PARTIAL_BILL: BillSession = {
  ...EMPTY_BILL,
  id: "b_partial",
  billName: "Bakmi Malam",
  participants: [
    { id: "p1", name: "Siti", emoji: "🦊", color: "#E85D3F" },
    { id: "p2", name: "Budi", emoji: "🐼", color: "#2E8B67" },
  ],
  items: [
    { id: "i1", name: "Bakmi Ayam", price: 35000, quantity: 1 },
    { id: "i2", name: "Es Teh", price: 10000, quantity: 2 },
  ],
  tethers: [{ itemId: "i1", participantIds: ["p1"] }],
  payerId: "p1",
};

describe("New-user workspace workflow", () => {
  beforeEach(() => {
    window.localStorage.clear();
    setAppLanguage("id");
  });

  it("places Tambah Teman above Yang Nalangin, collapses customizer by default, and hides disabled select & empty presets", () => {
    render(
      <CrewTab
        bill={EMPTY_BILL}
        split={calculateSplit(EMPTY_BILL)}
        friendPresets={[]}
        onAddParticipant={vi.fn()}
        onUpdateParticipant={vi.fn()}
        onDeleteParticipant={vi.fn()}
        onSavePreset={vi.fn()}
        onApplyPreset={vi.fn()}
        onDeletePreset={vi.fn()}
        onSetPayerId={vi.fn()}
        onSetPaymentNote={vi.fn()}
      />
    );

    const addHeading = screen.getByText("Tambah Teman");
    const payerHeading = screen.getByText("Yang Nalangin (Pembayar)");
    expect(
      addHeading.compareDocumentPosition(payerHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // No disabled select and no premature empty preset card
    expect(document.querySelector("select")).toBeNull();
    expect(screen.queryByText("Preset Grup")).not.toBeInTheDocument();

    // Customization starts collapsed and expands on click
    expect(screen.queryByText("Pilih Avatar")).not.toBeInTheDocument();
    const customizeButtons = screen.getAllByRole("button", {
      name: "Ubah avatar, warna & gelar",
    });
    expect(customizeButtons).toHaveLength(2);
    fireEvent.click(customizeButtons[1]);
    expect(screen.getByText("Pilih Avatar")).toBeInTheDocument();
  });

  it("shows empty state CTAs in RecapTab when missing items or friends, and partial notice when unassigned", () => {
    const onGoToItems = vi.fn();
    const onGoToCrew = vi.fn();
    const onGoToCanvas = vi.fn();
    const onSplitUnassignedItems = vi.fn();

    const { rerender } = render(
      <RecapTab
        bill={EMPTY_BILL}
        split={calculateSplit(EMPTY_BILL)}
        isDownloadingImage={false}
        onShareBill={vi.fn()}
        onDownloadImage={vi.fn()}
        onCopyLink={vi.fn()}
        onOpenQrDialog={vi.fn()}
        onCopyPayment={vi.fn()}
        onToggleParticipantSettled={vi.fn()}
        onGoToItems={onGoToItems}
        onGoToCrew={onGoToCrew}
      />
    );

    expect(screen.getByText("Rekap belum siap")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bagikan Tagihan" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tambah Menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Tambah Teman" }));
    expect(onGoToItems).toHaveBeenCalledTimes(1);
    expect(onGoToCrew).toHaveBeenCalledTimes(1);

    rerender(
      <RecapTab
        bill={PARTIAL_BILL}
        split={calculateSplit(PARTIAL_BILL)}
        isDownloadingImage={false}
        onShareBill={vi.fn()}
        onDownloadImage={vi.fn()}
        onCopyLink={vi.fn()}
        onOpenQrDialog={vi.fn()}
        onCopyPayment={vi.fn()}
        onToggleParticipantSettled={vi.fn()}
        onGoToCanvas={onGoToCanvas}
        onSplitUnassignedItems={onSplitUnassignedItems}
      />
    );

    expect(screen.getByText("Masih ada 1 menu yang belum dibagi.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Bagi Sisa" }));
    fireEvent.click(screen.getByRole("button", { name: "Bagi di Kanvas" }));
    expect(onSplitUnassignedItems).toHaveBeenCalledTimes(1);
    expect(onGoToCanvas).toHaveBeenCalledTimes(1);
  });

  it("disables Selesaikan, omits LanguageToggle, and shows Bill baru when TopWorkspaceBar bill is empty", () => {
    render(
      <MemoryRouter>
        <TopWorkspaceBar
          bills={[EMPTY_BILL]}
          activeBill={EMPTY_BILL}
          split={calculateSplit(EMPTY_BILL)}
          layoutMode="split"
          showSettings={false}
          onChangeLayoutMode={vi.fn()}
          onToggleSettings={vi.fn()}
          onSwitchBill={vi.fn()}
          onCreateBill={vi.fn()}
          onDeleteBill={vi.fn()}
          onBillNameChange={vi.fn()}
          onOpenShareDialog={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText("Bill baru")).toBeInTheDocument();
    expect(screen.queryByText(/0 item belum dibagi/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "ID" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "EN" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Selesaikan" })).toBeDisabled();
  });

  it("moves LanguageToggle inside WorkspacePage Settings panel and switches language without focusing the API key input", () => {
    window.history.replaceState(null, "", "/app");
    render(
      <MemoryRouter>
        <WorkspacePage />
      </MemoryRouter>
    );

    expect(screen.queryByRole("button", { name: "EN" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pengaturan" }));

    expect(screen.getByText("Bahasa")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Tutup dialog|Close dialog/i })
    ).not.toBeInTheDocument();
    const apiKeyInput = screen.getByPlaceholderText("Tempel Gemini API Key di sini");
    expect(document.activeElement).not.toBe(apiKeyInput);

    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    expect(screen.getByText("Language")).toBeInTheDocument();
    const settingsBtn = screen.getByRole("button", { name: "Settings" });
    expect(settingsBtn).toBeInTheDocument();

    fireEvent.click(settingsBtn);
    expect(screen.queryByText("Language")).not.toBeInTheDocument();
  });
});
