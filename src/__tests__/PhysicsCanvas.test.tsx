import { Profiler } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import "@/lib/i18n";
import PhysicsCanvas from "@/components/PhysicsCanvas";
import {
  FRIEND_HEIGHT,
  FRIEND_MIN_WIDTH,
  ITEM_HEIGHT,
  ITEM_WIDTH,
  clampNode,
  getCanvasBounds,
  getItemDefaultPos,
  getParticipantDefaultPos,
  resolvePillOverlaps,
  type SimNode,
} from "@/components/canvas/canvasMath";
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

const DENSE_BILL: BillSession = {
  id: "b_dense_7x9",
  billName: "Makan Malam Bareng",
  createdAt: "2026-12-27T00:00:00.000Z",
  updatedAt: "2026-12-27T00:00:00.000Z",
  participants: [
    { id: "p1", name: "Richie", emoji: "🦁", color: "#E85D3F" },
    { id: "p2", name: "Siti", emoji: "🦊", color: "#2E8B67" },
    { id: "p3", name: "Budi", emoji: "🐼", color: "#2563EB" },
    { id: "p4", name: "Rina", emoji: "🐰", color: "#D97706" },
    { id: "p5", name: "Dimas", emoji: "🐸", color: "#7C3AED" },
    { id: "p6", name: "Nadia", emoji: "🐨", color: "#0D9488" },
    { id: "p7", name: "Fajar", emoji: "🐯", color: "#DB2777" },
  ],
  items: [
    { id: "i1", name: "Ayam Bakar", price: 145000, quantity: 1 },
    { id: "i2", name: "Gurame Asam Manis", price: 120000, quantity: 1 },
    { id: "i3", name: "Kangkung Hotplate", price: 42000, quantity: 1 },
    { id: "i4", name: "Cumi Goreng Tepung", price: 68000, quantity: 1 },
    { id: "i5", name: "Nasi Putih Bakul", price: 56000, quantity: 1 },
    { id: "i6", name: "Es Teh Manis", price: 12000, quantity: 5 },
    { id: "i7", name: "Es Jeruk Segar", price: 18000, quantity: 2 },
    { id: "i8", name: "Tahu Tempe Goreng", price: 32000, quantity: 1 },
    { id: "i9", name: "Sambal Matah", price: 20000, quantity: 1 },
  ],
  tethers: [
    { itemId: "i1", participantIds: ["p1", "p2", "p3", "p4", "p5"] },
    { itemId: "i2", participantIds: ["p1", "p2", "p5", "p6", "p7"] },
    { itemId: "i3", participantIds: ["p2", "p3", "p4", "p6"] },
    { itemId: "i4", participantIds: ["p1", "p3", "p4", "p5", "p7"] },
    { itemId: "i5", participantIds: ["p1", "p2", "p3", "p4", "p5", "p6", "p7"] },
    { itemId: "i6", participantIds: ["p1", "p2", "p3", "p6", "p7"] },
    { itemId: "i7", participantIds: ["p4", "p5"] },
    { itemId: "i8", participantIds: ["p1", "p2", "p3", "p4", "p6", "p7"] },
    { itemId: "i9", participantIds: ["p1", "p4", "p7"] },
  ],
  tax: 10,
  serviceCharge: 5,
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

describe("PhysicsCanvas 7-person × 9-item performance", () => {
  it("renders zero SVG filter/feDropShadow elements", () => {
    const { container } = render(
      <PhysicsCanvas
        bill={DENSE_BILL}
        split={calculateSplit(DENSE_BILL)}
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

    expect(container.querySelectorAll("svg filter").length).toBe(0);
    expect(container.querySelectorAll("svg feDropShadow").length).toBe(0);
    expect(container.querySelectorAll(".krum-node-friend").length).toBe(7);
    expect(container.querySelectorAll(".krum-node-item").length).toBe(9);
  });

  it("mutates viewport transform directly with zero React re-renders during pan, pinch, and wheel", () => {
    let commitCount = 0;
    const onRender = () => {
      commitCount += 1;
    };

    render(
      <Profiler id="physics-canvas" onRender={onRender}>
        <PhysicsCanvas
          bill={DENSE_BILL}
          split={calculateSplit(DENSE_BILL)}
          selectedItemId={null}
          onSelectItem={vi.fn()}
          onToggleTether={vi.fn()}
          onAddTether={vi.fn()}
          onClearItemTethers={vi.fn()}
          onSplitItemWithAll={vi.fn()}
          onSplitUnassignedItems={vi.fn()}
          onClearActiveBill={vi.fn()}
        />
      </Profiler>
    );

    const svg = screen.getByRole("application");
    const viewport = svg.querySelector('[data-viewport="true"]');
    expect(viewport).not.toBeNull();

    const commitsBefore = commitCount;
    const initialTransform = viewport?.getAttribute("transform");
    const initialZoom = readZoomPercent();

    // Pan drag: 5 consecutive moves
    dispatchPointer(svg, "pointerdown", 10, 100, 100);
    for (let step = 1; step <= 5; step += 1) {
      dispatchPointer(svg, "pointermove", 10, 100 + step * 25, 100 + step * 18);
    }
    expect(svg.getAttribute("data-dragging")).toBe("true");
    const afterPanTransform = viewport?.getAttribute("transform");
    expect(afterPanTransform).not.toBe(initialTransform);
    dispatchPointer(svg, "pointerup", 10, 225, 190);
    expect(svg.getAttribute("data-dragging")).toBeNull();

    // 2-pointer pinch: 3 consecutive moves
    dispatchPointer(svg, "pointerdown", 1, 180, 220);
    dispatchPointer(svg, "pointerdown", 2, 280, 220);
    dispatchPointer(svg, "pointermove", 2, 340, 220);
    dispatchPointer(svg, "pointermove", 2, 410, 220);
    dispatchPointer(svg, "pointermove", 2, 460, 220);
    const afterPinchZoom = readZoomPercent();
    expect(afterPinchZoom).toBeGreaterThan(initialZoom);
    const afterPinchTransform = viewport?.getAttribute("transform");
    expect(afterPinchTransform).not.toBe(afterPanTransform);
    dispatchPointer(svg, "pointerup", 1, 180, 220);
    dispatchPointer(svg, "pointerup", 2, 460, 220);

    // 3 ctrl+wheel zoom events
    fireEvent.wheel(svg, { ctrlKey: true, deltaY: -35, clientX: 250, clientY: 250 });
    fireEvent.wheel(svg, { ctrlKey: true, deltaY: -35, clientX: 250, clientY: 250 });
    fireEvent.wheel(svg, { ctrlKey: true, deltaY: 50, clientX: 250, clientY: 250 });
    const afterWheelTransform = viewport?.getAttribute("transform");
    expect(afterWheelTransform).not.toBe(afterPinchTransform);
    expect(readZoomPercent()).not.toBe(afterPinchZoom);

    expect(commitCount).toBe(commitsBefore);
  });

  it("places 16 nodes in 2 columns with zero overlaps inside dynamic bounds and never clamps pinned nodes", () => {
    const pCount = DENSE_BILL.participants.length;
    const iCount = DENSE_BILL.items.length;
    const totalNodes = pCount + iCount;
    const bounds = getCanvasBounds(totalNodes);

    const nodes: SimNode[] = [
      ...DENSE_BILL.participants.map((p, idx) => {
        const pos = getParticipantDefaultPos(idx, pCount, iCount, false);
        const w = Math.max(FRIEND_MIN_WIDTH, Math.max(p.name.length, 10) * 8 + 68);
        return {
          id: p.id,
          type: "participant" as const,
          radius: 74,
          hw: w / 2,
          hh: FRIEND_HEIGHT / 2,
          x: pos.x,
          y: pos.y,
        };
      }),
      ...DENSE_BILL.items.map((item, idx) => {
        const pos = getItemDefaultPos(idx, iCount);
        return {
          id: item.id,
          type: "item" as const,
          radius: 66,
          hw: ITEM_WIDTH / 2,
          hh: ITEM_HEIGHT / 2,
          x: pos.x,
          y: pos.y,
        };
      }),
    ];

    // Confirm items split into 2 distinct columns when total > 6
    const itemXs = new Set(
      DENSE_BILL.items.map((_, idx) => getItemDefaultPos(idx, iCount).x)
    );
    expect(itemXs.size).toBe(2);

    resolvePillOverlaps(nodes, 16);
    for (const node of nodes) {
      clampNode(node, bounds);
    }

    for (const node of nodes) {
      expect(node.x).toBeGreaterThanOrEqual(bounds.minX);
      expect(node.x).toBeLessThanOrEqual(bounds.maxX);
      expect(node.y).toBeGreaterThanOrEqual(bounds.minY);
      expect(node.y).toBeLessThanOrEqual(bounds.maxY);
    }

    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        const overlapX = a.hw + b.hw - Math.abs((b.x ?? 0) - (a.x ?? 0));
        const overlapY = a.hh + b.hh - Math.abs((b.y ?? 0) - (a.y ?? 0));
        expect(overlapX > 0 && overlapY > 0).toBe(false);
      }
    }

    // Pinned node must never be clamped while actively dragged
    const pinned: SimNode = {
      id: "dragged",
      type: "participant",
      radius: 74,
      hw: 72,
      hh: 29,
      x: bounds.maxX + 250,
      y: bounds.minY - 180,
      fx: bounds.maxX + 250,
      fy: bounds.minY - 180,
    };
    clampNode(pinned, bounds);
    expect(pinned.x).toBe(bounds.maxX + 250);
    expect(pinned.y).toBe(bounds.minY - 180);
  });
});
