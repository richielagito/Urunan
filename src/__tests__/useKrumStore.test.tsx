import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useKrumStore } from "@/hooks/useKrumStore";
import { encodeShareHash } from "@/lib/shareCodec";
import type { BillSession } from "@/types/bill";

describe("useKrumStore", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/app");
  });

  it("initializes with the starter bill when localStorage and URL hash are empty", () => {
    const { result } = renderHook(() => useKrumStore());
    expect(result.current.isInitialized).toBe(true);
    expect(result.current.isReadOnly).toBe(false);
    expect(result.current.bills).toHaveLength(1);
    expect(result.current.activeBill.billName).toBe("Kopi & Bakmi Menteng");
    expect(result.current.activeBill.participants).toHaveLength(3);
    expect(result.current.activeBill.items).toHaveLength(3);
  });

  it("migrates legacy urunan_session_state seamlessly", () => {
    window.localStorage.setItem(
      "urunan_session_state",
      JSON.stringify({
        participants: [{ id: "p1", name: "Dewi", emoji: "🐱", color: "#E85D3F" }],
        items: [{ id: "i1", name: "Bakso", price: 25000, quantity: 2 }],
        tethers: [{ itemId: "i1", participantIds: ["p1"] }],
        tax: 5000,
        serviceCharge: 0,
        discount: 0,
        otherFees: 0,
        billName: "Warung Lama",
      })
    );

    const { result } = renderHook(() => useKrumStore());
    expect(result.current.activeBill.billName).toBe("Warung Lama");
    expect(result.current.activeBill.participants[0].name).toBe("Dewi");
    expect(result.current.activeBill.payerId).toBe("p1");
  });

  it("supports multi-bill create, switch, and delete", () => {
    const { result } = renderHook(() => useKrumStore());
    const initialId = result.current.activeBillId;

    act(() => {
      result.current.createNewBill("Ngopi Sore");
    });

    expect(result.current.bills).toHaveLength(2);
    expect(result.current.activeBill.billName).toBe("Ngopi Sore");
    const newId = result.current.activeBillId;

    act(() => {
      result.current.switchBill(initialId);
    });
    expect(result.current.activeBillId).toBe(initialId);

    act(() => {
      result.current.deleteBill(newId);
    });
    expect(result.current.bills).toHaveLength(1);
    expect(result.current.activeBillId).toBe(initialId);
  });

  it("supports CRUD, tether actions, split all, and undo", () => {
    const { result } = renderHook(() => useKrumStore());

    let addedItemId = "";
    act(() => {
      addedItemId = result.current.addItem("Matcha Latte", 35000, 1);
    });
    expect(result.current.activeBill.items).toHaveLength(4);
    expect(result.current.canUndo).toBe(true);

    act(() => {
      result.current.toggleTether(addedItemId, "p1");
    });
    expect(
      result.current.activeBill.tethers.find((t) => t.itemId === addedItemId)
        ?.participantIds
    ).toEqual(["p1"]);

    act(() => {
      result.current.splitItemWithAll(addedItemId);
    });
    expect(
      result.current.activeBill.tethers.find((t) => t.itemId === addedItemId)
        ?.participantIds
    ).toHaveLength(3);

    act(() => {
      result.current.undo();
    });
    expect(
      result.current.activeBill.tethers.find((t) => t.itemId === addedItemId)
        ?.participantIds
    ).toEqual(["p1"]);

    act(() => {
      result.current.splitAllItemsEqually();
    });
    expect(result.current.split.isSplitComplete).toBe(true);
  });

  it("enforces read-only guards on ALL mutations and allows cloning locally", () => {
    const shared: BillSession = {
      id: "shared_1",
      billName: "Shared Brunch",
      createdAt: "2026-12-24T00:00:00.000Z",
      updatedAt: "2026-12-24T00:00:00.000Z",
      participants: [
        { id: "p1", name: "Rina", emoji: "🐱", color: "#E85D3F" },
        { id: "p2", name: "Tono", emoji: "🐶", color: "#3B7DDD" },
      ],
      items: [{ id: "i1", name: "Croissant", price: 30000, quantity: 1 }],
      tethers: [{ itemId: "i1", participantIds: ["p1"] }],
      tax: 3000,
      serviceCharge: 0,
      discount: 0,
      otherFees: 0,
      payerId: "p1",
      paymentNote: "QRIS Rina",
    };

    window.history.replaceState(null, "", `/app${encodeShareHash(shared)}`);
    const { result } = renderHook(() => useKrumStore());

    expect(result.current.isReadOnly).toBe(true);
    expect(result.current.activeBill.billName).toBe("Shared Brunch");

    // Attempt mutations including tether operations — ALL must be ignored
    act(() => {
      result.current.addItem("Blocked", 99999, 1);
      result.current.addParticipant("Blocked User", "👻", "#000000");
      result.current.toggleTether("i1", "p2");
      result.current.addTether("i1", "p2");
      result.current.clearItemTethers("i1");
      result.current.splitAllItemsEqually();
      result.current.splitUnassignedItemsEqually();
      result.current.toggleParticipantSettled("p2");
      result.current.setTax(99999);
      result.current.clearActiveBill();
    });

    expect(result.current.activeBill.items).toHaveLength(1);
    expect(result.current.activeBill.participants).toHaveLength(2);
    expect(result.current.activeBill.tethers[0].participantIds).toEqual(["p1"]);
    expect(result.current.activeBill.settledParticipantIds ?? []).toEqual([]);
    expect(result.current.activeBill.tax).toBe(3000);

    // Clone exits read-only mode and persists into local bills
    act(() => {
      result.current.cloneSharedBill();
    });

    expect(result.current.isReadOnly).toBe(false);
    expect(window.location.hash).toBe("");
    expect(result.current.bills.length).toBe(2);
    expect(result.current.activeBill.billName).toBe("Shared Brunch");

    act(() => {
      result.current.toggleTether("i1", "p2");
    });
    expect(result.current.activeBill.tethers[0].participantIds).toEqual([
      "p1",
      "p2",
    ]);
  });

  it("splits only unassigned items with splitUnassignedItemsEqually and toggles settled state", () => {
    const { result } = renderHook(() => useKrumStore());

    let newItemId = "";
    act(() => {
      newItemId = result.current.addItem("Es Teh Manis", 10000, 1);
    });
    expect(result.current.split.unassignedItemCount).toBe(1);

    const existingItem = result.current.activeBill.items[0];
    const existingBefore = [
      ...(result.current.activeBill.tethers.find((t) => t.itemId === existingItem.id)
        ?.participantIds ?? []),
    ];

    act(() => {
      result.current.splitUnassignedItemsEqually();
    });
    expect(result.current.split.unassignedItemCount).toBe(0);
    expect(
      result.current.activeBill.tethers.find((t) => t.itemId === newItemId)
        ?.participantIds
    ).toHaveLength(3);
    expect(
      result.current.activeBill.tethers.find((t) => t.itemId === existingItem.id)
        ?.participantIds
    ).toEqual(existingBefore);

    const transferTarget = result.current.split.transfers[0]?.from.id;
    expect(transferTarget).toBeTruthy();

    act(() => {
      result.current.toggleParticipantSettled(transferTarget);
    });
    expect(result.current.split.transfers[0].isSettled).toBe(true);

    act(() => {
      result.current.toggleParticipantSettled(transferTarget);
    });
    expect(result.current.split.transfers[0].isSettled).toBe(false);
  });
});
