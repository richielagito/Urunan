import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import "@/lib/i18n";
import TopWorkspaceBar from "@/components/TopWorkspaceBar";
import { calculateSplit } from "@/lib/splitMath";
import type { BillSession } from "@/types/bill";

function makeBill(id: string, billName: string): BillSession {
  return {
    id,
    billName,
    createdAt: "2026-12-24T00:00:00.000Z",
    updatedAt: "2026-12-24T00:00:00.000Z",
    participants: [{ id: "p1", name: "Siti", emoji: "🦊", color: "#E85D3F" }],
    items: [{ id: "i1", name: "Bakmi Ayam", price: 45000, quantity: 1 }],
    tethers: [{ itemId: "i1", participantIds: ["p1"] }],
    tax: 0,
    serviceCharge: 0,
    discount: 0,
    otherFees: 0,
    payerId: "p1",
    paymentNote: "",
  };
}

describe("TopWorkspaceBar", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders editable place name input, updates on typing, and clears on × button", () => {
    const bill = makeBill("b1", "Kopi Menteng");
    const onBillNameChange = vi.fn();

    render(
      <MemoryRouter>
        <TopWorkspaceBar
          bills={[bill]}
          activeBill={bill}
          split={calculateSplit(bill)}
          layoutMode="split"
          showSettings={false}
          onChangeLayoutMode={vi.fn()}
          onToggleSettings={vi.fn()}
          onSwitchBill={vi.fn()}
          onCreateBill={vi.fn()}
          onDeleteBill={vi.fn()}
          onBillNameChange={onBillNameChange}
          onOpenShareDialog={vi.fn()}
        />
      </MemoryRouter>
    );

    const input = screen.getByDisplayValue("Kopi Menteng");
    expect(input).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "Ramen Senopati" } });
    expect(onBillNameChange).toHaveBeenCalledWith("Ramen Senopati");

    const clearBtn = screen.getByRole("button", { name: /hapus nama tempat|clear place name/i });
    fireEvent.click(clearBtn);
    expect(onBillNameChange).toHaveBeenCalledWith("");
    expect(document.querySelector("#krum-bill-switcher")).toBeNull();
  });

  it("renders compact #krum-bill-switcher when multiple bills exist and switches bills", () => {
    const b1 = makeBill("b1", "Kopi Menteng");
    const b2 = makeBill("b2", "Sate Senayan");
    const onSwitchBill = vi.fn();

    render(
      <MemoryRouter>
        <TopWorkspaceBar
          bills={[b1, b2]}
          activeBill={b1}
          split={calculateSplit(b1)}
          layoutMode="split"
          showSettings={false}
          onChangeLayoutMode={vi.fn()}
          onToggleSettings={vi.fn()}
          onSwitchBill={onSwitchBill}
          onCreateBill={vi.fn()}
          onDeleteBill={vi.fn()}
          onBillNameChange={vi.fn()}
          onOpenShareDialog={vi.fn()}
        />
      </MemoryRouter>
    );

    const switcher = document.querySelector("#krum-bill-switcher") as HTMLSelectElement;
    expect(switcher).toBeTruthy();

    fireEvent.change(switcher, { target: { value: "b2" } });
    expect(onSwitchBill).toHaveBeenCalledWith("b2");
  });
});
