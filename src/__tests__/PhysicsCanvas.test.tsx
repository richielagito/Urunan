import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import "@/lib/i18n";
import PhysicsCanvas from "@/components/PhysicsCanvas";
import { calculateSplit } from "@/lib/splitMath";
import type { BillSession } from "@/types/bill";

const SAMPLE_BILL: BillSession = {
  id: "b_pinch",
  billName: "Test Cafe",
  createdAt: "2026-12-24T00:00:00.000Z",
  updatedAt: "2026-12-24T00:00:00.000Z",
  participants: [
    { id: "p1", name: "Siti", emoji: "🦊", color: "#E85D3F" },
    { id: "p2", name: "Budi", emoji: "🐼", color: "#2E8B67" },
  ],
  items: [{ id: "i1", name: "Kopi", price: 30000, quantity: 1 }],
  tethers: [{ itemId: "i1", participantIds: ["p1", "p2"] }],
  tax: 0,
  serviceCharge: 0,
  discount: 0,
  otherFees: 0,
  payerId: "p1",
  paymentNote: "",
};

function readZoomPercent(): number {
  const el = screen.getByText(/^\d+%$/);
  return parseInt(el.textContent?.replace("%", "") ?? "0", 10);
}

function dispatchPointer(
  target: Element,
  type: "pointerdown" | "pointermove" | "pointerup",
  pointerId: number,
  clientX: number,
  clientY: number
) {
  const EventCtor =
    typeof PointerEvent !== "undefined" ? PointerEvent : MouseEvent;
  const evt = new EventCtor(type, {
    bubbles: true,
    cancelable: true,
  });
  Object.defineProperty(evt, "clientX", { value: clientX });
  Object.defineProperty(evt, "clientY", { value: clientY });
  Object.defineProperty(evt, "pointerId", { value: pointerId });
  Object.defineProperty(evt, "pointerType", { value: "touch" });
  act(() => {
    target.dispatchEvent(evt);
  });
}

describe("PhysicsCanvas pinch-to-zoom", () => {
  it("zooms in on 2-pointer spread and zooms out on 2-pointer pinch-in", () => {
    render(
      <PhysicsCanvas
        bill={SAMPLE_BILL}
        split={calculateSplit(SAMPLE_BILL)}
        selectedItemId={null}
        onSelectItem={vi.fn()}
        onToggleTether={vi.fn()}
        onAddTether={vi.fn()}
        onClearItemTethers={vi.fn()}
        onSplitItemWithAll={vi.fn()}
        onSplitUnassignedItems={vi.fn()}
        onClearActiveBill={vi.fn()}
      />
    );

    const svg = screen.getByRole("application");
    const initial = readZoomPercent();

    // Start 2 touch pointers 100px apart
    dispatchPointer(svg, "pointerdown", 1, 200, 200);
    dispatchPointer(svg, "pointerdown", 2, 300, 200);

    // Spread to 200px apart -> should zoom in significantly
    dispatchPointer(svg, "pointermove", 2, 400, 200);
    const zoomedIn = readZoomPercent();
    expect(zoomedIn).toBeGreaterThan(initial);

    // Pinch back to 50px apart -> should zoom out below zoomedIn and initial
    dispatchPointer(svg, "pointermove", 2, 250, 200);
    const zoomedOut = readZoomPercent();
    expect(zoomedOut).toBeLessThan(initial);

    dispatchPointer(svg, "pointerup", 1, 200, 200);
    dispatchPointer(svg, "pointerup", 2, 250, 200);
  });

  it("zooms smoothly on trackpad ctrl+wheel pinch gestures", () => {
    render(
      <PhysicsCanvas
        bill={SAMPLE_BILL}
        split={calculateSplit(SAMPLE_BILL)}
        selectedItemId={null}
        onSelectItem={vi.fn()}
        onToggleTether={vi.fn()}
        onAddTether={vi.fn()}
        onClearItemTethers={vi.fn()}
        onSplitItemWithAll={vi.fn()}
        onSplitUnassignedItems={vi.fn()}
        onClearActiveBill={vi.fn()}
      />
    );

    const svg = screen.getByRole("application");
    const initial = readZoomPercent();

    fireEvent.wheel(svg, { ctrlKey: true, deltaY: -40, clientX: 250, clientY: 250 });
    const afterPinchIn = readZoomPercent();
    expect(afterPinchIn).toBeGreaterThan(initial);

    fireEvent.wheel(svg, { ctrlKey: true, deltaY: 80, clientX: 250, clientY: 250 });
    const afterPinchOut = readZoomPercent();
    expect(afterPinchOut).toBeLessThan(afterPinchIn);
  });
});
