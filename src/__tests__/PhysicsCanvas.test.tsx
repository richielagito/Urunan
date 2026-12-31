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
  buildRingSegments,
  buildSilkCurve,
  clampNode,
  getBarycenterItemOrder,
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

  it("places 16 nodes in clean bipartite columns (1 item col for <=11, 2 for 12+) with zero overlaps inside dynamic bounds and never clamps pinned nodes", () => {
    const pCount = DENSE_BILL.participants.length;
    const iCount = DENSE_BILL.items.length;
    const totalNodes = pCount + iCount;
    const bounds = getCanvasBounds(totalNodes);

    const nodes: SimNode[] = [
      ...DENSE_BILL.participants.map((p, idx) => {
        const pos = getParticipantDefaultPos(idx, pCount, iCount, false);
        const w = Math.max(FRIEND_MIN_WIDTH, Math.max(p.name.length, 10) * 7.2 + 54);
        return {
          id: p.id,
          type: "participant" as const,
          radius: 36,
          hw: w / 2,
          hh: FRIEND_HEIGHT / 2,
          x: pos.x,
          y: pos.y,
        };
      }),
      ...DENSE_BILL.items.map((item, idx) => {
        const pos = getItemDefaultPos(idx, iCount, false);
        return {
          id: item.id,
          type: "item" as const,
          radius: 32,
          hw: ITEM_WIDTH / 2,
          hh: ITEM_HEIGHT / 2,
          x: pos.x,
          y: pos.y,
        };
      }),
    ];

    // Confirm friends sit left of items and <=11 items stay in 1 crisp column
    const maxFriendX = Math.max(
      ...nodes.filter((n) => n.type === "participant").map((n) => (n.x ?? 0) + n.hw)
    );
    const minItemX = Math.min(
      ...nodes.filter((n) => n.type === "item").map((n) => (n.x ?? 0) - n.hw)
    );
    expect(maxFriendX).toBeLessThan(minItemX);

    const singleColXs = new Set(
      DENSE_BILL.items.map((_, idx) => getItemDefaultPos(idx, iCount, false).x)
    );
    expect(singleColXs.size).toBe(1);

    const twoColXs = new Set(
      Array.from({ length: 12 }, (_, idx) => getItemDefaultPos(idx, 12, false).x)
    );
    expect(twoColXs.size).toBe(2);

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
      radius: 36,
      hw: 64,
      hh: 23,
      x: bounds.maxX + 250,
      y: bounds.minY - 180,
      fx: bounds.maxX + 250,
      fy: bounds.minY - 180,
    };
    clampNode(pinned, bounds);
    expect(pinned.x).toBe(bounds.maxX + 250);
    expect(pinned.y).toBe(bounds.minY - 180);
  });

  it("orders items by barycenter near connected friends and floats unassigned items to the top", () => {
    const ordered = getBarycenterItemOrder(
      ["iBottom", "iUnassigned", "iTop", "iMid"],
      ["p1", "p2", "p3"],
      [
        ["iBottom", "p3"],
        ["iTop", "p1"],
        ["iMid", "p1"],
        ["iMid", "p3"],
      ]
    );
    expect(ordered).toEqual(["iUnassigned", "iTop", "iMid", "iBottom"]);
  });

  it("connects silk S-curves to facing edge ports and swaps sides when friend drags past an item", () => {
    const normal = buildSilkCurve(
      { x: 800, y: 1000, hw: 64 },
      { x: 1180, y: 1040, hw: 78 }
    );
    expect(normal.sx).toBe(864);
    expect(normal.ex).toBe(1102);

    const flipped = buildSilkCurve(
      { x: 1320, y: 1000, hw: 64 },
      { x: 1100, y: 1040, hw: 78 }
    );
    expect(flipped.sx).toBe(1256);
    expect(flipped.ex).toBe(1178);
  });

  it("builds segmented ring arc paths only when 2 or more owners share an item", () => {
    expect(buildRingSegments(["#E85D3F"], 0, 0, 19.5)).toHaveLength(0);
    const segs2 = buildRingSegments(["#E85D3F", "#2E8B67"], 0, 0, 19.5);
    expect(segs2).toHaveLength(2);
    expect(segs2[0].color).toBe("#E85D3F");
    expect(segs2[1].d).toContain("A 19.50 19.50");

    const segs5 = buildRingSegments(["#111", "#222", "#333", "#444", "#555"], 0, 0, 19.5);
    expect(segs5).toHaveLength(5);
  });

  it("hides midpoint beads at rest, blooms focused links on friend or item tap, and dismisses on Escape", () => {
    const onSelectItem = vi.fn();
    const { container, rerender } = render(
      <PhysicsCanvas
        bill={DENSE_BILL}
        split={calculateSplit(DENSE_BILL)}
        selectedItemId={null}
        onSelectItem={onSelectItem}
        onToggleTether={vi.fn()}
        onAddTether={vi.fn()}
        onClearItemTethers={vi.fn()}
        onSplitItemWithAll={vi.fn()}
        onSplitUnassignedItems={vi.fn()}
        onClearActiveBill={vi.fn()}
      />
    );

    // At rest: 0 visible unlink beads
    const visibleRestingBeads = Array.from(
      container.querySelectorAll(".krum-link-bead")
    ).filter((el) => (el as HTMLElement).style.opacity === "1");
    expect(visibleRestingBeads).toHaveLength(0);

    // All resting lines are whisper-soft (<= 0.30 opacity on dense 42-link bill)
    const restingPaths = Array.from(
      container.querySelectorAll(".krum-links-layer path[stroke-opacity]")
    );
    expect(restingPaths.length).toBe(42);
    for (const p of restingPaths) {
      expect(Number(p.getAttribute("stroke-opacity"))).toBeLessThanOrEqual(0.3);
    }

    // Tap Richie (keyboard Enter triggers toggleSpotlight cleanly)
    const richieNode = screen.getByRole("button", { name: /Richie/i });
    fireEvent.keyDown(richieNode, { key: "Enter" });

    // Richie has 7 links: exactly 7 vivid strokes (>= 0.85) and 7 visible beads
    const vividAfterFriend = Array.from(
      container.querySelectorAll(".krum-links-layer path[stroke-opacity]")
    ).filter((p) => Number(p.getAttribute("stroke-opacity")) >= 0.85);
    expect(vividAfterFriend).toHaveLength(7);
    const beadsAfterFriend = Array.from(
      container.querySelectorAll(".krum-link-bead")
    ).filter((el) => (el as HTMLElement).style.opacity === "1");
    expect(beadsAfterFriend).toHaveLength(7);

    // Escape clears friend spotlight
    fireEvent.keyDown(window, { key: "Escape" });
    const beadsAfterEsc = Array.from(
      container.querySelectorAll(".krum-link-bead")
    ).filter((el) => (el as HTMLElement).style.opacity === "1");
    expect(beadsAfterEsc).toHaveLength(0);

    // Selecting food item i9 (3 owners) blooms exactly those 3 links and beads
    rerender(
      <PhysicsCanvas
        bill={DENSE_BILL}
        split={calculateSplit(DENSE_BILL)}
        selectedItemId="i9"
        onSelectItem={onSelectItem}
        onToggleTether={vi.fn()}
        onAddTether={vi.fn()}
        onClearItemTethers={vi.fn()}
        onSplitItemWithAll={vi.fn()}
        onSplitUnassignedItems={vi.fn()}
        onClearActiveBill={vi.fn()}
      />
    );
    const vividAfterItem = Array.from(
      container.querySelectorAll(".krum-links-layer path[stroke-opacity]")
    ).filter((p) => Number(p.getAttribute("stroke-opacity")) >= 0.85);
    expect(vividAfterItem).toHaveLength(3);
    const beadsAfterItem = Array.from(
      container.querySelectorAll(".krum-link-bead")
    ).filter((el) => (el as HTMLElement).style.opacity === "1");
    expect(beadsAfterItem).toHaveLength(3);

    // Escape calls onSelectItem(null)
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onSelectItem).toHaveBeenCalledWith(null);
  });
});

describe("PhysicsCanvas onboarding & partial states", () => {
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

  it("hides canvas chrome when empty and wires interactive onboarding CTAs", () => {
    const onStartAddItem = vi.fn();
    const onStartAddCrew = vi.fn();
    const onLoadSampleBill = vi.fn();

    const { container, rerender } = render(
      <PhysicsCanvas
        bill={EMPTY_BILL}
        split={calculateSplit(EMPTY_BILL)}
        selectedItemId={null}
        onSelectItem={vi.fn()}
        onToggleTether={vi.fn()}
        onAddTether={vi.fn()}
        onClearItemTethers={vi.fn()}
        onSplitItemWithAll={vi.fn()}
        onSplitUnassignedItems={vi.fn()}
        onClearActiveBill={vi.fn()}
        onStartAddItem={onStartAddItem}
        onStartAddCrew={onStartAddCrew}
        onLoadSampleBill={onLoadSampleBill}
      />
    );

    expect(container.querySelector(".krum-onboarding-card")).not.toBeNull();
    expect(container.querySelector(".krum-onboarding-card.krum-card-float")).toBeNull();
    expect(container.querySelector(".krum-card-float")).toBeNull();
    expect(screen.queryByRole("button", { name: /Zoom in|Perbesar/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Arrange|Rapikan/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Clear|Kosongkan/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/0 item belum dibagi|0 unassigned/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Tambah \/ Scan Menu|Add \/ Scan Items/i }));
    fireEvent.click(screen.getByRole("button", { name: /Tambah Teman|Add Friends/i }));
    fireEvent.click(screen.getByRole("button", { name: /Muat contoh bill|Load sample bill/i }));

    expect(onStartAddItem).toHaveBeenCalledTimes(1);
    expect(onStartAddCrew).toHaveBeenCalledTimes(1);
    expect(onLoadSampleBill).toHaveBeenCalledTimes(1);

    // Transition empty -> populated restores zoom label cleanly
    rerender(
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
        onStartAddItem={onStartAddItem}
        onStartAddCrew={onStartAddCrew}
        onLoadSampleBill={onLoadSampleBill}
      />
    );
    expect(readZoomPercent()).toBeGreaterThan(0);
  });

  it("shows contextual next-step banner for items-only and friends-only bills without 0 unassigned pill", () => {
    const itemsOnly: BillSession = {
      ...EMPTY_BILL,
      id: "b_items_only",
      items: [{ id: "i1", name: "Bakmi Ayam", price: 30000, quantity: 1 }],
    };
    const friendsOnly: BillSession = {
      ...EMPTY_BILL,
      id: "b_friends_only",
      participants: [{ id: "p1", name: "Rina", emoji: "🐱", color: "#E85D3F" }],
    };

    const onStartAddItem = vi.fn();
    const onStartAddCrew = vi.fn();

    const { rerender } = render(
      <PhysicsCanvas
        bill={itemsOnly}
        split={calculateSplit(itemsOnly)}
        selectedItemId={null}
        onSelectItem={vi.fn()}
        onToggleTether={vi.fn()}
        onAddTether={vi.fn()}
        onClearItemTethers={vi.fn()}
        onSplitItemWithAll={vi.fn()}
        onSplitUnassignedItems={vi.fn()}
        onClearActiveBill={vi.fn()}
        onStartAddItem={onStartAddItem}
        onStartAddCrew={onStartAddCrew}
      />
    );

    expect(screen.getByText(/1 menu siap|1 items ready/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Tambah Teman|Add Friends/i }));
    expect(onStartAddCrew).toHaveBeenCalledTimes(1);

    rerender(
      <PhysicsCanvas
        bill={friendsOnly}
        split={calculateSplit(friendsOnly)}
        selectedItemId={null}
        onSelectItem={vi.fn()}
        onToggleTether={vi.fn()}
        onAddTether={vi.fn()}
        onClearItemTethers={vi.fn()}
        onSplitItemWithAll={vi.fn()}
        onSplitUnassignedItems={vi.fn()}
        onClearActiveBill={vi.fn()}
        onStartAddItem={onStartAddItem}
        onStartAddCrew={onStartAddCrew}
      />
    );

    expect(screen.queryByText(/0 item belum dibagi|0 unassigned/i)).not.toBeInTheDocument();
    expect(screen.getByText(/1 teman siap — scan struk|1 friends ready — scan/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Tambah Menu|Add Items/i }));
    expect(onStartAddItem).toHaveBeenCalledTimes(1);
  });
});
