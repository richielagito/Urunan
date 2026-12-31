import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import type {
  BillSession,
  CustomBadgeKey,
  FriendGroupPreset,
  Participant,
  ReceiptItem,
  Tether,
} from "@/types/bill";
import { CERAMIC_COLORS } from "@/lib/format";
import { calculateSplit } from "@/lib/splitMath";
import {
  buildShareUrl,
  decodeShareCode,
  decodeShareHash,
  extractShareCodeFromPath,
  isShareHash,
} from "@/lib/shareCodec";

const BILLS_STORAGE_KEY = "krum_bills_v1";
const ACTIVE_BILL_STORAGE_KEY = "krum_active_bill_v1";
const API_KEY_STORAGE_KEY = "krum_gemini_api_key";
const SQUADS_STORAGE_KEY = "krum_squads_v1";

const LEGACY_SESSION_KEY = "urunan_session_state";
const LEGACY_API_KEY = "urunan_gemini_api_key";

const MAX_UNDO = 20;

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function cloneBill(bill: BillSession): BillSession {
  return {
    ...bill,
    participants: bill.participants.map((p) => ({ ...p })),
    items: bill.items.map((i) => ({ ...i })),
    tethers: bill.tethers.map((t) => ({
      itemId: t.itemId,
      participantIds: [...t.participantIds],
    })),
  };
}

export function createStarterBill(): BillSession {
  const now = new Date().toISOString();
  return {
    id: "bill_starter",
    billName: "Kopi & Bakmi Menteng",
    createdAt: now,
    updatedAt: now,
    participants: [
      { id: "p1", name: "Siti", emoji: "🦊", color: CERAMIC_COLORS[0] },
      { id: "p2", name: "Budi", emoji: "🐼", color: CERAMIC_COLORS[1] },
      { id: "p3", name: "Tejo", emoji: "🐨", color: CERAMIC_COLORS[2] },
    ],
    items: [
      { id: "i1", name: "Bakmi Ayam", price: 45000, quantity: 1 },
      { id: "i2", name: "Es Kopi Susu", price: 28000, quantity: 2 },
      { id: "i3", name: "Pangsit Goreng", price: 32000, quantity: 1 },
    ],
    tethers: [
      { itemId: "i1", participantIds: ["p1", "p2"] },
      { itemId: "i2", participantIds: ["p1", "p3"] },
      { itemId: "i3", participantIds: ["p1", "p2", "p3"] },
    ],
    tax: 13300,
    serviceCharge: 6650,
    discount: 0,
    otherFees: 0,
    payerId: "p1",
    paymentNote: "BCA 1234-5678-90 a.n. Siti",
  };
}

function createEmptyBill(title = ""): BillSession {
  const now = new Date().toISOString();
  return {
    id: makeId("bill"),
    billName: title,
    createdAt: now,
    updatedAt: now,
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
}

function migrateLegacySession(): BillSession | null {
  try {
    const raw = window.localStorage.getItem(LEGACY_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BillSession>;
    if (!parsed || !Array.isArray(parsed.participants) || !Array.isArray(parsed.items)) {
      return null;
    }
    const now = new Date().toISOString();
    const participants: Participant[] = parsed.participants.map((p) => ({
      id: String(p.id),
      name: String(p.name),
      emoji: typeof p.emoji === "string" ? p.emoji : "🦊",
      color: typeof p.color === "string" ? p.color : CERAMIC_COLORS[0],
    }));
    const items: ReceiptItem[] = parsed.items.map((i) => ({
      id: String(i.id),
      name: String(i.name),
      price: Math.max(0, Number(i.price) || 0),
      quantity: Math.max(1, Number(i.quantity) || 1),
    }));
    const tethers: Tether[] = Array.isArray(parsed.tethers)
      ? parsed.tethers.map((t) => ({
          itemId: String(t.itemId),
          participantIds: Array.isArray(t.participantIds)
            ? t.participantIds.map(String)
            : [],
        }))
      : [];

    return {
      id: makeId("bill"),
      billName:
        typeof parsed.billName === "string" ? parsed.billName : "Bill Sebelumnya",
      createdAt: now,
      updatedAt: now,
      participants,
      items,
      tethers,
      tax: Math.max(0, Number(parsed.tax) || 0),
      serviceCharge: Math.max(0, Number(parsed.serviceCharge) || 0),
      discount: Math.max(0, Number(parsed.discount) || 0),
      otherFees: Math.max(0, Number(parsed.otherFees) || 0),
      payerId: participants[0]?.id ?? null,
      paymentNote: "",
    };
  } catch {
    return null;
  }
}

function loadFriendPresets(): FriendGroupPreset[] {
  try {
    const raw = window.localStorage.getItem(SQUADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is FriendGroupPreset =>
        Boolean(
          item &&
            typeof item === "object" &&
            typeof (item as FriendGroupPreset).id === "string" &&
            typeof (item as FriendGroupPreset).name === "string" &&
            Array.isArray((item as FriendGroupPreset).members)
        )
    );
  } catch {
    return [];
  }
}

function loadInitialStoreState(): {
  bills: BillSession[];
  activeBillId: string;
  sharedBill: BillSession | null;
  isReadOnly: boolean;
  geminiApiKey: string;
  friendPresets: FriendGroupPreset[];
} {
  if (typeof window === "undefined") {
    const empty = createEmptyBill("");
    return {
      bills: [empty],
      activeBillId: empty.id,
      sharedBill: null,
      isReadOnly: false,
      geminiApiKey: "",
      friendPresets: [],
    };
  }

  let bills: BillSession[] | null = null;
  let activeBillId = "";

  try {
    const rawBills = window.localStorage.getItem(BILLS_STORAGE_KEY);
    if (rawBills) {
      const parsed = JSON.parse(rawBills) as BillSession[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        bills = parsed;
        const savedActive = window.localStorage.getItem(ACTIVE_BILL_STORAGE_KEY);
        activeBillId =
          savedActive && parsed.some((b) => b.id === savedActive)
            ? savedActive
            : parsed[0].id;
      }
    }
  } catch {
    // Fall through to migration / empty bill
  }

  if (!bills) {
    const migrated = migrateLegacySession();
    if (migrated) {
      bills = [migrated];
      activeBillId = migrated.id;
    } else {
      const empty = createEmptyBill("");
      bills = [empty];
      activeBillId = empty.id;
    }
  }

  const pathCode = extractShareCodeFromPath(window.location.pathname);
  const decoded = pathCode
    ? decodeShareCode(pathCode)
    : decodeShareHash(window.location.hash);
  let geminiApiKey = "";
  try {
    geminiApiKey =
      window.localStorage.getItem(API_KEY_STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_API_KEY) ||
      "";
  } catch {
    geminiApiKey = "";
  }

  return {
    bills,
    activeBillId,
    sharedBill: decoded,
    isReadOnly: decoded !== null,
    geminiApiKey,
    friendPresets: loadFriendPresets(),
  };
}

export function useKrumStore() {
  const initialRef = useRef<ReturnType<typeof loadInitialStoreState> | null>(null);
  if (initialRef.current === null) {
    initialRef.current = loadInitialStoreState();
  }

  const [bills, setBills] = useState<BillSession[]>(() => initialRef.current!.bills);
  const [activeBillId, setActiveBillId] = useState<string>(
    () => initialRef.current!.activeBillId
  );
  const [sharedBill, setSharedBill] = useState<BillSession | null>(
    () => initialRef.current!.sharedBill
  );
  const [isReadOnly, setIsReadOnly] = useState<boolean>(
    () => initialRef.current!.isReadOnly
  );
  const [geminiApiKey, setGeminiApiKeyState] = useState<string>(
    () => initialRef.current!.geminiApiKey
  );
  const [friendPresets, setFriendPresets] = useState<FriendGroupPreset[]>(
    () => initialRef.current!.friendPresets
  );
  const [undoCount, setUndoCount] = useState<number>(0);

  const undoStackRef = useRef<BillSession[]>([]);
  const billsRef = useRef<BillSession[]>(bills);
  const activeBillIdRef = useRef<string>(activeBillId);
  const friendPresetsRef = useRef<FriendGroupPreset[]>(friendPresets);
  useEffect(() => {
    billsRef.current = bills;
    activeBillIdRef.current = activeBillId;
  }, [bills, activeBillId]);

  useEffect(() => {
    friendPresetsRef.current = friendPresets;
    try {
      window.localStorage.setItem(SQUADS_STORAGE_KEY, JSON.stringify(friendPresets));
    } catch {
      // Ignore storage quota errors
    }
  }, [friendPresets]);

  // Persist local bills whenever they change
  useEffect(() => {
    if (bills.length === 0) return;
    try {
      window.localStorage.setItem(BILLS_STORAGE_KEY, JSON.stringify(bills));
      if (activeBillId) {
        window.localStorage.setItem(ACTIVE_BILL_STORAGE_KEY, activeBillId);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [bills, activeBillId]);

  const setGeminiApiKey = useCallback((key: string) => {
    setGeminiApiKeyState(key);
    try {
      if (key) {
        window.localStorage.setItem(API_KEY_STORAGE_KEY, key);
      } else {
        window.localStorage.removeItem(API_KEY_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const activeBill = useMemo<BillSession>(() => {
    if (isReadOnly && sharedBill) return sharedBill;
    return bills.find((b) => b.id === activeBillId) ?? bills[0] ?? createStarterBill();
  }, [isReadOnly, sharedBill, bills, activeBillId]);

  const split = useMemo(() => calculateSplit(activeBill), [activeBill]);

  // Pure state transition — side effects (undo stack & undoCount) happen outside setBills updater
  const mutateActiveBill = useCallback(
    (updater: (bill: BillSession) => BillSession, recordUndo = true) => {
      if (isReadOnly) return;

      const currentBills = billsRef.current;
      const currentActiveId = activeBillIdRef.current;
      const target =
        currentBills.find((b) => b.id === currentActiveId) ?? currentBills[0];
      if (!target) return;

      const nextBill = {
        ...updater(target),
        updatedAt: new Date().toISOString(),
      };

      if (recordUndo) {
        undoStackRef.current.push(cloneBill(target));
        if (undoStackRef.current.length > MAX_UNDO) {
          undoStackRef.current.shift();
        }
        setUndoCount(undoStackRef.current.length);
      }

      const nextBills = currentBills.map((b) =>
        b.id === target.id ? nextBill : b
      );
      billsRef.current = nextBills;
      setBills(nextBills);
    },
    [isReadOnly]
  );

  const undo = useCallback(() => {
    if (isReadOnly) return;
    const previous = undoStackRef.current.pop();
    if (!previous) return;
    setUndoCount(undoStackRef.current.length);
    const nextBills = billsRef.current.map((bill) =>
      bill.id === previous.id ? previous : bill
    );
    billsRef.current = nextBills;
    setBills(nextBills);
  }, [isReadOnly]);

  const switchBill = useCallback((id: string) => {
    activeBillIdRef.current = id;
    setActiveBillId(id);
    undoStackRef.current = [];
    setUndoCount(0);
    setIsReadOnly(false);
    setSharedBill(null);
    if (
      typeof window !== "undefined" &&
      (isShareHash(window.location.hash) ||
        extractShareCodeFromPath(window.location.pathname))
    ) {
      window.history.replaceState(null, "", "/app");
    }
  }, []);

  const createNewBill = useCallback((title = "") => {
    const newBill = createEmptyBill(title);
    const nextBills = [newBill, ...billsRef.current];
    billsRef.current = nextBills;
    activeBillIdRef.current = newBill.id;
    setBills(nextBills);
    setActiveBillId(newBill.id);
    undoStackRef.current = [];
    setUndoCount(0);
    setIsReadOnly(false);
    setSharedBill(null);
    if (
      typeof window !== "undefined" &&
      (isShareHash(window.location.hash) ||
        extractShareCodeFromPath(window.location.pathname))
    ) {
      window.history.replaceState(null, "", "/app");
    }
  }, []);

  const deleteBill = useCallback(
    (id: string) => {
      if (isReadOnly) return;
      const currentBills = billsRef.current;
      if (currentBills.length <= 1) return;
      const remaining = currentBills.filter((b) => b.id !== id);
      billsRef.current = remaining;
      setBills(remaining);
      if (activeBillIdRef.current === id && remaining[0]) {
        activeBillIdRef.current = remaining[0].id;
        setActiveBillId(remaining[0].id);
        undoStackRef.current = [];
        setUndoCount(0);
      }
    },
    [isReadOnly]
  );

  const cloneSharedBill = useCallback(() => {
    if (!sharedBill) return;
    const now = new Date().toISOString();
    const cloned: BillSession = {
      ...cloneBill(sharedBill),
      id: makeId("bill"),
      createdAt: now,
      updatedAt: now,
    };
    const nextBills = [cloned, ...billsRef.current];
    billsRef.current = nextBills;
    activeBillIdRef.current = cloned.id;
    setBills(nextBills);
    setActiveBillId(cloned.id);
    setSharedBill(null);
    setIsReadOnly(false);
    undoStackRef.current = [];
    setUndoCount(0);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [sharedBill]);

  const setBillName = useCallback(
    (value: string) => mutateActiveBill((b) => ({ ...b, billName: value }), false),
    [mutateActiveBill]
  );

  const setTax = useCallback(
    (value: number) =>
      mutateActiveBill((b) => ({ ...b, tax: Math.max(0, value) }), false),
    [mutateActiveBill]
  );

  const setServiceCharge = useCallback(
    (value: number) =>
      mutateActiveBill(
        (b) => ({ ...b, serviceCharge: Math.max(0, value) }),
        false
      ),
    [mutateActiveBill]
  );

  const setDiscount = useCallback(
    (value: number) =>
      mutateActiveBill((b) => ({ ...b, discount: Math.max(0, value) }), false),
    [mutateActiveBill]
  );

  const setOtherFees = useCallback(
    (value: number) =>
      mutateActiveBill((b) => ({ ...b, otherFees: Math.max(0, value) }), false),
    [mutateActiveBill]
  );

  const setPayerId = useCallback(
    (payerId: string | null) =>
      mutateActiveBill((b) => ({ ...b, payerId }), true),
    [mutateActiveBill]
  );

  const setPaymentNote = useCallback(
    (paymentNote: string) =>
      mutateActiveBill((b) => ({ ...b, paymentNote }), false),
    [mutateActiveBill]
  );

  const addParticipant = useCallback(
    (
      name: string,
      emoji: string,
      color: string,
      customBadgeKey?: CustomBadgeKey
    ) => {
      mutateActiveBill((b) => {
        const newParticipant: Participant = {
          id: makeId("p"),
          name: name.trim() || "Teman",
          emoji: emoji || "🦊",
          color: color || CERAMIC_COLORS[b.participants.length % CERAMIC_COLORS.length],
        };
        if (customBadgeKey) {
          newParticipant.customBadgeKey = customBadgeKey;
        }
        return {
          ...b,
          participants: [...b.participants, newParticipant],
          payerId: b.payerId ?? newParticipant.id,
        };
      }, true);
    },
    [mutateActiveBill]
  );

  const updateParticipant = useCallback(
    (
      id: string,
      name: string,
      emoji: string,
      color: string,
      customBadgeKey?: CustomBadgeKey
    ) => {
      mutateActiveBill(
        (b) => ({
          ...b,
          participants: b.participants.map((p) => {
            if (p.id !== id) return p;
            const next: Participant = {
              id: p.id,
              name: name.trim() || p.name,
              emoji,
              color,
            };
            if (customBadgeKey) {
              next.customBadgeKey = customBadgeKey;
            }
            return next;
          }),
        }),
        true
      );
    },
    [mutateActiveBill]
  );

  const deleteParticipant = useCallback(
    (id: string) => {
      mutateActiveBill((b) => {
        const nextParticipants = b.participants.filter((p) => p.id !== id);
        const nextTethers = b.tethers.reduce<Tether[]>((acc, t) => {
          const filtered = t.participantIds.filter((pid) => pid !== id);
          if (filtered.length > 0) {
            acc.push({ ...t, participantIds: filtered });
          }
          return acc;
        }, []);
        const nextPayerId =
          b.payerId === id ? (nextParticipants[0]?.id ?? null) : b.payerId;
        return {
          ...b,
          participants: nextParticipants,
          tethers: nextTethers,
          payerId: nextPayerId,
        };
      }, true);
    },
    [mutateActiveBill]
  );

  const addItem = useCallback(
    (name: string, price: number, quantity = 1) => {
      const createdId = makeId("i");
      mutateActiveBill((b) => {
        const newItem: ReceiptItem = {
          id: createdId,
          name: name.trim() || "Item",
          price: Math.max(0, price),
          quantity: Math.max(1, quantity),
        };
        return { ...b, items: [...b.items, newItem] };
      }, true);
      return createdId;
    },
    [mutateActiveBill]
  );

  const updateItem = useCallback(
    (id: string, name: string, price: number, quantity: number) => {
      mutateActiveBill(
        (b) => ({
          ...b,
          items: b.items.map((item) =>
            item.id === id
              ? {
                  ...item,
                  name,
                  price: Math.max(0, price),
                  quantity: Math.max(1, quantity),
                }
              : item
          ),
        }),
        false
      );
    },
    [mutateActiveBill]
  );

  const deleteItem = useCallback(
    (id: string) => {
      mutateActiveBill(
        (b) => ({
          ...b,
          items: b.items.filter((i) => i.id !== id),
          tethers: b.tethers.filter((t) => t.itemId !== id),
        }),
        true
      );
    },
    [mutateActiveBill]
  );

  const addParsedItems = useCallback(
    (parsed: Array<{ name: string; price: number; quantity: number }>) => {
      mutateActiveBill((b) => {
        const added: ReceiptItem[] = parsed.map((item, idx) => ({
          id: `${makeId("scan")}_${idx}`,
          name: item.name.trim() || "Item",
          price: Math.max(0, Number(item.price) || 0),
          quantity: Math.max(1, Number(item.quantity) || 1),
        }));
        return { ...b, items: [...b.items, ...added] };
      }, true);
    },
    [mutateActiveBill]
  );

  const toggleTether = useCallback(
    (itemId: string, participantId: string) => {
      mutateActiveBill((b) => {
        const existing = b.tethers.find((t) => t.itemId === itemId);
        if (!existing) {
          return {
            ...b,
            tethers: [...b.tethers, { itemId, participantIds: [participantId] }],
          };
        }
        const exists = existing.participantIds.includes(participantId);
        const updatedIds = exists
          ? existing.participantIds.filter((pid) => pid !== participantId)
          : [...existing.participantIds, participantId];

        if (updatedIds.length === 0) {
          return {
            ...b,
            tethers: b.tethers.filter((t) => t.itemId !== itemId),
          };
        }

        return {
          ...b,
          tethers: b.tethers.map((t) =>
            t.itemId === itemId ? { ...t, participantIds: updatedIds } : t
          ),
        };
      }, true);
    },
    [mutateActiveBill]
  );

  const addTether = useCallback(
    (itemId: string, participantId: string) => {
      mutateActiveBill((b) => {
        const existing = b.tethers.find((t) => t.itemId === itemId);
        if (!existing) {
          return {
            ...b,
            tethers: [...b.tethers, { itemId, participantIds: [participantId] }],
          };
        }
        if (existing.participantIds.includes(participantId)) return b;
        return {
          ...b,
          tethers: b.tethers.map((t) =>
            t.itemId === itemId
              ? { ...t, participantIds: [...t.participantIds, participantId] }
              : t
          ),
        };
      }, true);
    },
    [mutateActiveBill]
  );

  const removeTether = useCallback(
    (itemId: string, participantId: string) => {
      mutateActiveBill((b) => {
        const existing = b.tethers.find((t) => t.itemId === itemId);
        if (!existing) return b;
        const updatedIds = existing.participantIds.filter((pid) => pid !== participantId);
        if (updatedIds.length === 0) {
          return {
            ...b,
            tethers: b.tethers.filter((t) => t.itemId !== itemId),
          };
        }
        return {
          ...b,
          tethers: b.tethers.map((t) =>
            t.itemId === itemId ? { ...t, participantIds: updatedIds } : t
          ),
        };
      }, true);
    },
    [mutateActiveBill]
  );

  const clearItemTethers = useCallback(
    (itemId: string) => {
      mutateActiveBill(
        (b) => ({
          ...b,
          tethers: b.tethers.filter((t) => t.itemId !== itemId),
        }),
        true
      );
    },
    [mutateActiveBill]
  );

  const splitItemWithAll = useCallback(
    (itemId: string) => {
      mutateActiveBill((b) => {
        const allIds = b.participants.map((p) => p.id);
        if (allIds.length === 0) return b;
        const existing = b.tethers.find((t) => t.itemId === itemId);
        const existingSet = new Set(existing?.participantIds ?? []);
        const alreadyAll =
          existing && allIds.every((id) => existingSet.has(id));

        if (alreadyAll) {
          return {
            ...b,
            tethers: b.tethers.filter((t) => t.itemId !== itemId),
          };
        }

        const otherTethers = b.tethers.filter((t) => t.itemId !== itemId);
        return {
          ...b,
          tethers: [...otherTethers, { itemId, participantIds: allIds }],
        };
      }, true);
    },
    [mutateActiveBill]
  );

  const splitAllItemsEqually = useCallback(() => {
    mutateActiveBill((b) => {
      const allIds = b.participants.map((p) => p.id);
      if (allIds.length === 0) return b;
      return {
        ...b,
        tethers: b.items.map((item) => ({
          itemId: item.id,
          participantIds: [...allIds],
        })),
      };
    }, true);
  }, [mutateActiveBill]);

  const splitUnassignedItemsEqually = useCallback(() => {
    mutateActiveBill((b) => {
      const validIds = new Set(b.participants.map((p) => p.id));
      const allIds = b.participants.map((p) => p.id);
      if (allIds.length === 0) return b;
      const tetherByItem = new Map(b.tethers.map((t) => [t.itemId, t]));
      const nextTethers: Tether[] = [];

      for (const item of b.items) {
        const existing = tetherByItem.get(item.id);
        const validAssigned = existing
          ? existing.participantIds.filter((pid) => validIds.has(pid))
          : [];
        if (validAssigned.length > 0) {
          nextTethers.push({ itemId: item.id, participantIds: validAssigned });
        } else {
          nextTethers.push({ itemId: item.id, participantIds: [...allIds] });
        }
      }
      return { ...b, tethers: nextTethers };
    }, true);
  }, [mutateActiveBill]);

  const toggleParticipantSettled = useCallback(
    (participantId: string) => {
      mutateActiveBill((b) => {
        const current = new Set(b.settledParticipantIds ?? []);
        if (current.has(participantId)) {
          current.delete(participantId);
        } else {
          current.add(participantId);
        }
        return { ...b, settledParticipantIds: Array.from(current) };
      }, true);
    },
    [mutateActiveBill]
  );

  const clearActiveBill = useCallback(() => {
    mutateActiveBill(
      (b) => ({
        ...b,
        participants: [],
        items: [],
        tethers: [],
        tax: 0,
        serviceCharge: 0,
        discount: 0,
        otherFees: 0,
        payerId: null,
        paymentNote: "",
        settledParticipantIds: [],
      }),
      true
    );
  }, [mutateActiveBill]);

  const loadSampleBill = useCallback(() => {
    if (isReadOnly) return;
    mutateActiveBill((b) => {
      const sample = createStarterBill();
      return {
        ...sample,
        id: b.id,
        createdAt: b.createdAt,
        updatedAt: new Date().toISOString(),
      };
    }, true);
  }, [isReadOnly, mutateActiveBill]);

  const saveCurrentCrewAsPreset = useCallback(
    (presetName: string): FriendGroupPreset | null => {
      if (isReadOnly) return null;
      const trimmedName = presetName.trim();
      const targetBill =
        billsRef.current.find((b) => b.id === activeBillIdRef.current) ??
        billsRef.current[0];
      if (!trimmedName || !targetBill || targetBill.participants.length === 0) {
        return null;
      }

      const payerIdx = targetBill.participants.findIndex(
        (p) => p.id === targetBill.payerId
      );
      const members = targetBill.participants.map((p) =>
        p.customBadgeKey
          ? {
              name: p.name,
              emoji: p.emoji,
              color: p.color,
              customBadgeKey: p.customBadgeKey,
            }
          : { name: p.name, emoji: p.emoji, color: p.color }
      );
      const existingIdx = friendPresetsRef.current.findIndex(
        (preset) => preset.name.toLowerCase() === trimmedName.toLowerCase()
      );
      const nextPreset: FriendGroupPreset = {
        id:
          existingIdx >= 0
            ? friendPresetsRef.current[existingIdx].id
            : makeId("squad"),
        name: trimmedName,
        members,
        defaultPayerIndex: payerIdx >= 0 ? payerIdx : 0,
        defaultPaymentNote: targetBill.paymentNote.trim() || undefined,
      };

      const nextList =
        existingIdx >= 0
          ? friendPresetsRef.current.map((preset, idx) =>
              idx === existingIdx ? nextPreset : preset
            )
          : [nextPreset, ...friendPresetsRef.current];

      friendPresetsRef.current = nextList;
      setFriendPresets(nextList);
      return nextPreset;
    },
    [isReadOnly]
  );

  const applyFriendPreset = useCallback(
    (
      presetId: string
    ): { mode: "replaced" | "merged"; count: number; presetName: string } | null => {
      if (isReadOnly) return null;
      const preset = friendPresetsRef.current.find((p) => p.id === presetId);
      if (!preset) return null;

      let outcome: { mode: "replaced" | "merged"; count: number; presetName: string } = {
        mode: "replaced",
        count: 0,
        presetName: preset.name,
      };

      mutateActiveBill((b) => {
        const hasTethers = b.tethers.some((th) => th.participantIds.length > 0);
        if (!hasTethers) {
          const nextParticipants: Participant[] = preset.members.map((m) => {
            const p: Participant = {
              id: makeId("p"),
              name: m.name,
              emoji: m.emoji,
              color: m.color,
            };
            if (m.customBadgeKey) p.customBadgeKey = m.customBadgeKey;
            return p;
          });
          const payerIdx = preset.defaultPayerIndex ?? 0;
          const nextPayerId =
            nextParticipants[payerIdx]?.id ?? nextParticipants[0]?.id ?? null;
          outcome = {
            mode: "replaced",
            count: nextParticipants.length,
            presetName: preset.name,
          };
          return {
            ...b,
            participants: nextParticipants,
            payerId: nextPayerId,
            paymentNote: b.paymentNote.trim()
              ? b.paymentNote
              : preset.defaultPaymentNote ?? "",
            settledParticipantIds: [],
          };
        }

        const existingNames = new Set(
          b.participants.map((p) => p.name.trim().toLowerCase())
        );
        const added: Participant[] = [];
        for (const m of preset.members) {
          const key = m.name.trim().toLowerCase();
          if (existingNames.has(key)) continue;
          existingNames.add(key);
          const p: Participant = {
            id: makeId("p"),
            name: m.name,
            emoji: m.emoji,
            color: m.color,
          };
          if (m.customBadgeKey) p.customBadgeKey = m.customBadgeKey;
          added.push(p);
        }
        outcome = {
          mode: "merged",
          count: added.length,
          presetName: preset.name,
        };
        if (added.length === 0) return b;
        return {
          ...b,
          participants: [...b.participants, ...added],
          payerId: b.payerId ?? added[0]?.id ?? null,
        };
      }, true);

      return outcome;
    },
    [isReadOnly, mutateActiveBill]
  );

  const deleteFriendPreset = useCallback(
    (presetId: string) => {
      if (isReadOnly) return;
      const nextList = friendPresetsRef.current.filter((p) => p.id !== presetId);
      friendPresetsRef.current = nextList;
      setFriendPresets(nextList);
    },
    [isReadOnly]
  );

  const generateShareUrl = useCallback(
    () => buildShareUrl(activeBill),
    [activeBill]
  );

  return {
    bills,
    activeBill,
    activeBillId,
    split,
    isReadOnly,
    isInitialized: true,
    geminiApiKey,
    friendPresets,
    canUndo: undoCount > 0 && !isReadOnly,
    setGeminiApiKey,
    undo,
    switchBill,
    createNewBill,
    deleteBill,
    cloneSharedBill,
    setBillName,
    setTax,
    setServiceCharge,
    setDiscount,
    setOtherFees,
    setPayerId,
    setPaymentNote,
    addParticipant,
    updateParticipant,
    deleteParticipant,
    saveCurrentCrewAsPreset,
    applyFriendPreset,
    deleteFriendPreset,
    addItem,
    updateItem,
    deleteItem,
    addParsedItems,
    toggleTether,
    addTether,
    removeTether,
    clearItemTethers,
    splitItemWithAll,
    splitAllItemsEqually,
    splitUnassignedItemsEqually,
    toggleParticipantSettled,
    clearActiveBill,
    loadSampleBill,
    generateShareUrl,
  };
}
