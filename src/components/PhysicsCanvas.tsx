import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";
import * as d3 from "d3-force";
import {
  Plus,
  Minus,
  RotateCcw,
  Maximize2,
  Trash2,
  X,
  Info,
  ArrowRight,
  Users,
  Check,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BillSession, SplitCalculation } from "@/types/bill";
import { formatRupiah } from "@/lib/format";
import QuickAssignDock from "@/components/QuickAssignDock";
import {
  CanvasEmptyOnboarding,
  CanvasNextStepBanner,
} from "@/components/canvas/CanvasOnboarding";
import {
  FIT_MAX_ZOOM,
  FRIEND_HEIGHT,
  FRIEND_MIN_WIDTH,
  INITIAL_ZOOM,
  ITEM_HEIGHT,
  ITEM_WIDTH,
  MAX_ZOOM,
  MIN_ZOOM,
  VIRTUAL_CENTER,
  buildBezierCurve,
  buildSilkCurve,
  buildTopologySpecJson,
  clampNode,
  getBarycenterItemOrder,
  getCanvasBounds,
  getItemDefaultPos,
  getParticipantDefaultPos,
  resolvePillOverlaps,
  type CanvasBounds,
  type LinkElements,
  type SimLink,
  type SimNode,
  type TopologySpec,
} from "@/components/canvas/canvasMath";
import {
  CanvasFriendsLayer,
  CanvasItemsLayer,
  CanvasTethersLayer,
} from "@/components/canvas/CanvasSvgLayers";

interface PhysicsCanvasProps {
  bill: BillSession;
  split: SplitCalculation;
  selectedItemId: string | null;
  onSelectItem: (itemId: string | null) => void;
  onToggleTether: (itemId: string, participantId: string) => void;
  onAddTether: (itemId: string, participantId: string) => void;
  onClearItemTethers: (itemId: string) => void;
  onSplitItemWithAll: (itemId: string) => void;
  onSplitUnassignedItems: () => void;
  onClearActiveBill: () => void;
  onStartAddItem?: () => void;
  onStartAddCrew?: () => void;
  onLoadSampleBill?: () => void;
  onGoToRecap?: () => void;
}

interface GestureEventLike extends UIEvent {
  scale: number;
  clientX: number;
  clientY: number;
}

interface DragState {
  active: boolean;
  mode: "pan" | "move-friend" | "connect-item";
  nodeId: string | null;
  startClientX: number;
  startClientY: number;
  startPanX: number;
  startPanY: number;
  moved: boolean;
  simReheated: boolean;
  hoverFriendId: string | null;
  aboutToClear: boolean;
}

const INITIAL_BOUNDS: CanvasBounds = getCanvasBounds(0);

function createIdleDragState(): DragState {
  return {
    active: false,
    mode: "pan",
    nodeId: null,
    startClientX: 0,
    startClientY: 0,
    startPanX: 0,
    startPanY: 0,
    moved: false,
    simReheated: false,
    hoverFriendId: null,
    aboutToClear: false,
  };
}

export default function PhysicsCanvas({
  bill,
  split,
  selectedItemId,
  onSelectItem,
  onToggleTether,
  onAddTether,
  onClearItemTethers,
  onSplitItemWithAll,
  onSplitUnassignedItems,
  onClearActiveBill,
  onStartAddItem,
  onStartAddCrew,
  onLoadSampleBill,
  onGoToRecap,
}: PhysicsCanvasProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const viewportRef = useRef<SVGGElement>(null);
  const zoomLabelRef = useRef<HTMLSpanElement>(null);
  const previewPathRef = useRef<SVGPathElement>(null);

  const nodeElsRef = useRef<Map<string, SVGGElement>>(new Map());
  const linkElsRef = useRef<Map<string, Partial<LinkElements>>>(new Map());

  const simulationRef = useRef<d3.Simulation<SimNode, SimLink> | null>(null);
  const simNodesRef = useRef<SimNode[]>([]);
  const simLinksRef = useRef<SimLink[]>([]);
  const simNodeByIdRef = useRef<Map<string, SimNode>>(new Map());
  const lastPaintedPosRef = useRef<Map<string, { x: number; y: number }>>(
    new Map()
  );
  const movedIdsRef = useRef<Set<string>>(new Set());
  const prevPositionsRef = useRef<
    Map<string, { x: number; y: number; vx: number; vy: number }>
  >(new Map());
  const boundsRef = useRef<CanvasBounds>(INITIAL_BOUNDS);
  const lastBillIdRef = useRef<string | null>(null);
  const wasVisibleRef = useRef(false);
  const prevFitWidthRef = useRef(0);
  const prevNodeCountRef = useRef(0);
  const prevHadBothSidesRef = useRef(false);
  const confirmClearTimerRef = useRef<number | null>(null);

  const isCanvasEmpty = bill.items.length === 0 && bill.participants.length === 0;
  const hasOnlyItems = bill.items.length > 0 && bill.participants.length === 0;
  const hasOnlyFriends = bill.participants.length > 0 && bill.items.length === 0;

  // Start at 0x0 so we wait for real ResizeObserver dimensions before fitting
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [showHint, setShowHint] = useState(true);
  const [hoveredFriendId, setHoveredFriendId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [spotlightFriendId, setSpotlightFriendId] = useState<string | null>(null);
  const [clearingItemId, setClearingItemId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const zoomRef = useRef(INITIAL_ZOOM);
  const panRef = useRef({ x: 0, y: 0 });
  const dimsRef = useRef(dimensions);
  const svgRectRef = useRef<DOMRect | null>(null);
  const svgRectTimestampRef = useRef(0);

  useEffect(() => {
    dimsRef.current = dimensions;
  }, [dimensions]);

  useEffect(() => {
    return () => {
      if (confirmClearTimerRef.current !== null) {
        window.clearTimeout(confirmClearTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (spotlightFriendId) {
        setSpotlightFriendId(null);
      } else if (selectedItemId) {
        onSelectItem(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onSelectItem, selectedItemId, spotlightFriendId]);

  const dragRef = useRef<DragState>({
    active: false,
    mode: "pan",
    nodeId: null,
    startClientX: 0,
    startClientY: 0,
    startPanX: 0,
    startPanY: 0,
    moved: false,
    simReheated: false,
    hoverFriendId: null,
    aboutToClear: false,
  });
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
    startPanX: number;
    startPanY: number;
    startMidX: number;
    startMidY: number;
  } | null>(null);

  const refreshSvgRect = useCallback((): DOMRect | null => {
    const rect = svgRef.current?.getBoundingClientRect() ?? null;
    svgRectRef.current = rect;
    svgRectTimestampRef.current = performance.now();
    return rect;
  }, []);

  const setSvgDragging = useCallback((dragging: boolean) => {
    const svg = svgRef.current;
    if (!svg) return;
    if (dragging) {
      svg.setAttribute("data-dragging", "true");
    } else {
      svg.removeAttribute("data-dragging");
    }
  }, []);

  // Direct DOM viewport mutation — zero React re-renders during pan/zoom/pinch
  const applyViewportTransform = useCallback(
    (nextPan: { x: number; y: number }, nextZoom: number) => {
      panRef.current = nextPan;
      zoomRef.current = nextZoom;
      viewportRef.current?.setAttribute(
        "transform",
        `translate(${nextPan.x.toFixed(2)}, ${nextPan.y.toFixed(2)}) scale(${nextZoom.toFixed(4)})`
      );
      if (zoomLabelRef.current) {
        zoomLabelRef.current.textContent = `${Math.round(nextZoom * 100)}%`;
      }
    },
    []
  );

  useLayoutEffect(() => {
    applyViewportTransform(panRef.current, zoomRef.current);
  }, [applyViewportTransform, isCanvasEmpty]);

  // Measure canvas cleanly with ResizeObserver and keep SVG rect cache fresh
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const nextW = el.clientWidth;
      const nextH = el.clientHeight;
      setDimensions((prev) =>
        prev.width === nextW && prev.height === nextH
          ? prev
          : { width: nextW, height: nextH }
      );
      refreshSvgRect();
    };
    const invalidateRect = () => {
      svgRectRef.current = null;
    };
    measure();

    window.addEventListener("scroll", invalidateRect, true);
    window.addEventListener("resize", invalidateRect);

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => {
        ro.disconnect();
        window.removeEventListener("scroll", invalidateRect, true);
        window.removeEventListener("resize", invalidateRect);
      };
    }
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", invalidateRect, true);
      window.removeEventListener("resize", invalidateRect);
    };
  }, [refreshSvgRect]);

  // Dirty-checked, allocation-free direct DOM paint — zero React re-renders per tick
  const paintGraphDom = useCallback((force = false) => {
    const nodeMap = simNodeByIdRef.current;
    const lastPosMap = lastPaintedPosRef.current;
    const movedIds = movedIdsRef.current;
    movedIds.clear();

    for (const n of simNodesRef.current) {
      if (n.x === undefined || n.y === undefined) continue;
      const prev = lastPosMap.get(n.id);
      if (
        !force &&
        prev &&
        Math.abs(n.x - prev.x) < 0.15 &&
        Math.abs(n.y - prev.y) < 0.15
      ) {
        continue;
      }
      const el = nodeElsRef.current.get(n.id);
      if (el) {
        el.setAttribute("transform", `translate(${n.x.toFixed(1)}, ${n.y.toFixed(1)})`);
      }
      if (prev) {
        prev.x = n.x;
        prev.y = n.y;
      } else {
        lastPosMap.set(n.id, { x: n.x, y: n.y });
      }
      movedIds.add(n.id);
    }

    if (!force && movedIds.size === 0) return;

    for (const link of simLinksRef.current) {
      if (
        !force &&
        !movedIds.has(link.itemId) &&
        !movedIds.has(link.participantId)
      ) {
        continue;
      }
      const itemNode = nodeMap.get(link.itemId);
      const partNode = nodeMap.get(link.participantId);
      const refs = linkElsRef.current.get(link.id);
      if (
        !refs ||
        !itemNode ||
        !partNode ||
        itemNode.x === undefined ||
        itemNode.y === undefined ||
        partNode.x === undefined ||
        partNode.y === undefined
      ) {
        continue;
      }
      const { d, mx, my } = buildSilkCurve(
        { x: partNode.x, y: partNode.y, hw: partNode.hw },
        { x: itemNode.x, y: itemNode.y, hw: itemNode.hw }
      );
      refs.path?.setAttribute("d", d);
      refs.hit?.setAttribute("d", d);
      refs.beadGroup?.setAttribute(
        "transform",
        `translate(${mx.toFixed(1)}, ${my.toFixed(1)})`
      );
    }
  }, []);

  // Compute exact bounding box around all nodes and center inside safe viewport area
  const fitToView = useCallback(
    (w?: number, h?: number) => {
      const width = w ?? dimsRef.current.width;
      const height = h ?? dimsRef.current.height;
      if (width <= 0 || height <= 0) return;
      prevFitWidthRef.current = width;

      const nodes = simNodesRef.current;
      if (nodes.length === 0) {
        applyViewportTransform(
          {
            x: width / 2 - VIRTUAL_CENTER * INITIAL_ZOOM,
            y: height / 2 - VIRTUAL_CENTER * INITIAL_ZOOM,
          },
          INITIAL_ZOOM
        );
        return;
      }

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      for (const n of nodes) {
        if (n.x === undefined || n.y === undefined) continue;
        const hw = n.hw + 8;
        const hh = n.hh + 8;
        minX = Math.min(minX, n.x - hw);
        maxX = Math.max(maxX, n.x + hw);
        minY = Math.min(minY, n.y - hh);
        maxY = Math.max(maxY, n.y + hh);
      }

      if (!Number.isFinite(minX) || !Number.isFinite(maxX)) return;

      const isNarrow = width < 640;
      const padTop = isNarrow ? 58 : 66;
      const padBottom = isNarrow ? 64 : 74;
      const padLeft = isNarrow ? 12 : 24;
      const padRight = isNarrow ? 14 : 58;

      const safeW = Math.max(120, width - padLeft - padRight);
      const safeH = Math.max(120, height - padTop - padBottom);
      const boxW = Math.max(180, maxX - minX + 18);
      const boxH = Math.max(140, maxY - minY + 18);

      const nextZoom = Math.max(
        MIN_ZOOM,
        Math.min(FIT_MAX_ZOOM, Math.min(safeW / boxW, safeH / boxH))
      );
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;
      const safeCenterX = padLeft + safeW / 2;
      const safeCenterY = padTop + safeH / 2;

      applyViewportTransform(
        {
          x: safeCenterX - midX * nextZoom,
          y: safeCenterY - midY * nextZoom,
        },
        nextZoom
      );
    },
    [applyViewportTransform]
  );

  // Derive stable topology JSON so price/name/settled edits never rebuild physics
  const topologySpecJson = useMemo(() => buildTopologySpecJson(bill), [bill]);

  // Build / refresh calm bipartite anchor-guided simulation when topology changes
  useEffect(() => {
    const spec = JSON.parse(topologySpecJson) as TopologySpec;
    const isBillSwitch = lastBillIdRef.current !== spec.billId;
    if (isBillSwitch) {
      prevPositionsRef.current.clear();
      lastBillIdRef.current = spec.billId;
    } else {
      for (const n of simNodesRef.current) {
        if (n.x !== undefined && n.y !== undefined) {
          prevPositionsRef.current.set(n.id, {
            x: n.x,
            y: n.y,
            vx: n.vx ?? 0,
            vy: n.vy ?? 0,
          });
        }
      }
    }

    const isNarrow = dimsRef.current.width > 0 && dimsRef.current.width < 640;
    const orderedItemIds = getBarycenterItemOrder(
      spec.items,
      spec.participants.map((p) => p.id),
      spec.links
    );

    const nextNodes: SimNode[] = [];
    const nextNodeById = new Map<string, SimNode>();
    let hasUncachedNode = isBillSwitch;

    spec.participants.forEach((p, idx) => {
      const def = getParticipantDefaultPos(
        idx,
        spec.participants.length,
        orderedItemIds.length,
        isNarrow
      );
      const prev = prevPositionsRef.current.get(p.id);
      const estWidth = Math.max(
        FRIEND_MIN_WIDTH,
        Math.max(Math.min(p.nameLen, 10) + 2, 10) * 7.2 + 54
      );
      if (!prev) hasUncachedNode = true;
      const node: SimNode = {
        id: p.id,
        type: "participant",
        radius: 36,
        hw: estWidth / 2,
        hh: FRIEND_HEIGHT / 2,
        anchorX: def.x,
        anchorY: def.y,
        x: prev?.x ?? def.x,
        y: prev?.y ?? def.y,
        vx: prev?.vx ?? 0,
        vy: prev?.vy ?? 0,
      };
      nextNodes.push(node);
      nextNodeById.set(node.id, node);
    });

    orderedItemIds.forEach((itemId, idx) => {
      const def = getItemDefaultPos(idx, orderedItemIds.length, isNarrow);
      const prev = prevPositionsRef.current.get(itemId);
      if (!prev) hasUncachedNode = true;
      const node: SimNode = {
        id: itemId,
        type: "item",
        radius: 32,
        hw: ITEM_WIDTH / 2,
        hh: ITEM_HEIGHT / 2,
        anchorX: def.x,
        anchorY: def.y,
        x: prev?.x ?? def.x,
        y: prev?.y ?? def.y,
        vx: prev?.vx ?? 0,
        vy: prev?.vy ?? 0,
      };
      nextNodes.push(node);
      nextNodeById.set(node.id, node);
    });

    const nextLinks: SimLink[] = spec.links.map(([itemId, pid]) => ({
      id: `${itemId}::${pid}`,
      itemId,
      participantId: pid,
      source: itemId,
      target: pid,
    }));

    const bounds = getCanvasBounds(nextNodes.length);
    boundsRef.current = bounds;
    simNodesRef.current = nextNodes;
    simLinksRef.current = nextLinks;
    simNodeByIdRef.current = nextNodeById;
    lastPaintedPosRef.current.clear();

    if (simulationRef.current) {
      simulationRef.current.stop();
    }

    const sim = d3
      .forceSimulation<SimNode>(nextNodes)
      .velocityDecay(0.42)
      .alphaDecay(0.045)
      .alphaMin(0.015)
      .force(
        "anchorX",
        d3.forceX<SimNode>((d) => d.anchorX ?? VIRTUAL_CENTER).strength(0.24)
      )
      .force(
        "anchorY",
        d3.forceY<SimNode>((d) => d.anchorY ?? VIRTUAL_CENTER).strength(0.24)
      )
      .force(
        "collide",
        d3
          .forceCollide<SimNode>()
          .radius((d) => d.radius)
          .strength(0.65)
          .iterations(2)
      )
      .force(
        "link",
        d3
          .forceLink<SimNode, SimLink>(nextLinks)
          .id((d) => d.id)
          .distance(220)
          .strength(0.02)
      );

    // Pre-settle synchronously on fresh bills / new nodes; gently nudge on tether edits
    if (isBillSwitch || (hasUncachedNode && nextNodes.length > 0)) {
      sim.stop();
      for (let i = 0; i < 40; i += 1) {
        sim.tick();
        resolvePillOverlaps(nextNodes, 4);
        for (const n of nextNodes) clampNode(n, bounds);
      }
      resolvePillOverlaps(nextNodes, 12);
      for (const n of nextNodes) clampNode(n, bounds);
    } else {
      sim.alpha(0.05);
    }

    sim.on("tick", () => {
      resolvePillOverlaps(nextNodes, 4);
      for (const n of nextNodes) clampNode(n, bounds);
      paintGraphDom(false);
    });

    simulationRef.current = sim;
    paintGraphDom(true);

    let rafId: number | null = null;
    const becamePopulated = prevNodeCountRef.current === 0 && nextNodes.length > 0;
    const hasBothSidesNow = spec.items.length > 0 && spec.participants.length > 0;
    const completedBothSides = !prevHadBothSidesRef.current && hasBothSidesNow;
    prevNodeCountRef.current = nextNodes.length;
    prevHadBothSidesRef.current = hasBothSidesNow;

    if (
      (isBillSwitch || becamePopulated || completedBothSides) &&
      dimsRef.current.width > 0 &&
      dimsRef.current.height > 0
    ) {
      rafId = window.requestAnimationFrame(() => {
        fitToView(dimsRef.current.width, dimsRef.current.height);
      });
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      sim.on("tick", null);
      sim.stop();
    };
  }, [topologySpecJson, paintGraphDom, fitToView]);

  // Auto-fit when container becomes visible or changes width significantly (e.g. Split <-> Kanvas)
  useEffect(() => {
    const isVisible = dimensions.width > 0 && dimensions.height > 0;
    const widthChanged =
      isVisible &&
      prevFitWidthRef.current > 0 &&
      Math.abs(dimensions.width - prevFitWidthRef.current) > 120;
    let rafId: number | null = null;
    if (isVisible && (!wasVisibleRef.current || widthChanged)) {
      rafId = window.requestAnimationFrame(() => {
        paintGraphDom(true);
        fitToView(dimensions.width, dimensions.height);
      });
    }
    wasVisibleRef.current = isVisible;
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [dimensions.width, dimensions.height, paintGraphDom, fitToView]);

  // Non-passive wheel, trackpad pinch, Safari gesture, and multi-touch guards
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const curZoom = zoomRef.current;
      const curPan = panRef.current;
      const factor = e.ctrlKey
        ? Math.max(0.75, Math.min(1.33, Math.exp(-e.deltaY * 0.01)))
        : e.deltaY < 0
          ? 1.08
          : 1 / 1.08;
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, curZoom * factor));

      const rect =
        !svgRectRef.current || performance.now() - svgRectTimestampRef.current > 250
          ? refreshSvgRect()
          : svgRectRef.current;
      const mx = e.clientX - (rect?.left ?? 0);
      const my = e.clientY - (rect?.top ?? 0);
      const ratio = nextZoom / curZoom;
      const nextPan = {
        x: mx - (mx - curPan.x) * ratio,
        y: my - (my - curPan.y) * ratio,
      };

      applyViewportTransform(nextPan, nextZoom);
    };

    let gestureActive = false;
    let gestureBaseZoom = zoomRef.current;
    let gestureBasePan = panRef.current;
    let gestureAnchorX = 0;
    let gestureAnchorY = 0;

    const handleGestureStart = (rawEvent: Event) => {
      const e = rawEvent as GestureEventLike;
      e.preventDefault();
      if (pinchRef.current?.active || activePointersRef.current.size >= 2) {
        gestureActive = false;
        return;
      }
      const rect = refreshSvgRect();
      const offsetLeft = rect?.left ?? 0;
      const offsetTop = rect?.top ?? 0;
      const width = rect?.width ?? 0;
      const height = rect?.height ?? 0;
      gestureActive = true;
      gestureBaseZoom = zoomRef.current;
      gestureBasePan = panRef.current;
      gestureAnchorX = (e.clientX || offsetLeft + width / 2) - offsetLeft;
      gestureAnchorY = (e.clientY || offsetTop + height / 2) - offsetTop;
    };

    const handleGestureChange = (rawEvent: Event) => {
      const e = rawEvent as GestureEventLike;
      e.preventDefault();
      if (
        !gestureActive ||
        pinchRef.current?.active ||
        activePointersRef.current.size >= 2
      ) {
        return;
      }
      const nextZoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, gestureBaseZoom * (e.scale || 1))
      );
      const ratio = nextZoom / gestureBaseZoom;
      const nextPan = {
        x: gestureAnchorX - (gestureAnchorX - gestureBasePan.x) * ratio,
        y: gestureAnchorY - (gestureAnchorY - gestureBasePan.y) * ratio,
      };
      applyViewportTransform(nextPan, nextZoom);
    };

    const handleGestureEnd = (rawEvent: Event) => {
      rawEvent.preventDefault();
      gestureActive = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
      }
    };

    svg.addEventListener("wheel", handleWheel, { passive: false });
    svg.addEventListener("gesturestart", handleGestureStart, { passive: false });
    svg.addEventListener("gesturechange", handleGestureChange, { passive: false });
    svg.addEventListener("gestureend", handleGestureEnd, { passive: false });
    svg.addEventListener("touchmove", handleTouchMove, { passive: false });
    return () => {
      svg.removeEventListener("wheel", handleWheel);
      svg.removeEventListener("gesturestart", handleGestureStart);
      svg.removeEventListener("gesturechange", handleGestureChange);
      svg.removeEventListener("gestureend", handleGestureEnd);
      svg.removeEventListener("touchmove", handleTouchMove);
    };
  }, [applyViewportTransform, refreshSvgRect]);

  const clientToVirtual = (clientX: number, clientY: number) => {
    const rect = svgRectRef.current ?? refreshSvgRect();
    if (!rect) return { x: VIRTUAL_CENTER, y: VIRTUAL_CENTER };
    return {
      x: (clientX - rect.left - panRef.current.x) / zoomRef.current,
      y: (clientY - rect.top - panRef.current.y) / zoomRef.current,
    };
  };

  const handleArrange = () => {
    const isNarrow = dimsRef.current.width > 0 && dimsRef.current.width < 640;
    const nodeMap = simNodeByIdRef.current;
    const bounds = boundsRef.current;
    const validPartIds = new Set(bill.participants.map((p) => p.id));
    const validItemIds = new Set(bill.items.map((i) => i.id));
    const links: Array<[string, string]> = [];
    for (const tether of bill.tethers) {
      if (!validItemIds.has(tether.itemId)) continue;
      for (const pid of tether.participantIds) {
        if (validPartIds.has(pid)) links.push([tether.itemId, pid]);
      }
    }
    const orderedItemIds = getBarycenterItemOrder(
      bill.items.map((i) => i.id),
      bill.participants.map((p) => p.id),
      links
    );

    bill.participants.forEach((p, idx) => {
      const node = nodeMap.get(p.id);
      if (!node) return;
      const def = getParticipantDefaultPos(
        idx,
        bill.participants.length,
        orderedItemIds.length,
        isNarrow
      );
      node.anchorX = def.x;
      node.anchorY = def.y;
      node.x = def.x;
      node.y = def.y;
      node.vx = 0;
      node.vy = 0;
      node.fx = null;
      node.fy = null;
    });
    orderedItemIds.forEach((itemId, idx) => {
      const node = nodeMap.get(itemId);
      if (!node) return;
      const def = getItemDefaultPos(idx, orderedItemIds.length, isNarrow);
      node.anchorX = def.x;
      node.anchorY = def.y;
      node.x = def.x;
      node.y = def.y;
      node.vx = 0;
      node.vy = 0;
      node.fx = null;
      node.fy = null;
    });
    const sim = simulationRef.current;
    if (sim) {
      sim.stop();
      sim.alpha(0.5);
      for (let i = 0; i < 40; i += 1) {
        sim.tick();
        resolvePillOverlaps(simNodesRef.current, 4);
        for (const n of simNodesRef.current) clampNode(n, bounds);
      }
      resolvePillOverlaps(simNodesRef.current, 12);
      for (const n of simNodesRef.current) clampNode(n, bounds);
    }
    paintGraphDom(true);
    fitToView();
  };

  const zoomStep = (multiplier: number) => {
    const curZoom = zoomRef.current;
    const curPan = panRef.current;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, curZoom * multiplier));
    const cx = dimsRef.current.width / 2;
    const cy = dimsRef.current.height / 2;
    const ratio = nextZoom / curZoom;
    applyViewportTransform(
      {
        x: cx - (cx - curPan.x) * ratio,
        y: cy - (cy - curPan.y) * ratio,
      },
      nextZoom
    );
  };

  const cancelActiveDrag = useCallback(() => {
    const drag = dragRef.current;
    if (previewPathRef.current) {
      previewPathRef.current.setAttribute("d", "");
      previewPathRef.current.style.opacity = "0";
    }
    if (drag.mode === "move-friend" && drag.nodeId) {
      const node = simNodeByIdRef.current.get(drag.nodeId);
      if (node) {
        node.fx = null;
        node.fy = null;
      }
      simulationRef.current?.alphaTarget(0);
    }
    dragRef.current = createIdleDragState();
    setSvgDragging(false);
    setHoveredFriendId(null);
    setHoveredNodeId(null);
    setClearingItemId(null);
  }, [setSvgDragging]);

  const beginPinchFromPointers = useCallback(() => {
    const pts = Array.from(activePointersRef.current.values());
    if (pts.length < 2) return;
    const [p1, p2] = pts;
    const rect = refreshSvgRect();
    const offsetLeft = rect?.left ?? 0;
    const offsetTop = rect?.top ?? 0;
    const startDist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
    const startMidX = (p1.x + p2.x) / 2 - offsetLeft;
    const startMidY = (p1.y + p2.y) / 2 - offsetTop;
    pinchRef.current = {
      active: true,
      startDist,
      startZoom: zoomRef.current,
      startPanX: panRef.current.x,
      startPanY: panRef.current.y,
      startMidX,
      startMidY,
    };
    setSvgDragging(true);
  }, [refreshSvgRect, setSvgDragging]);

  const registerPointerDown = useCallback(
    (e: React.PointerEvent<Element>): boolean => {
      refreshSvgRect();
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        svgRef.current?.setPointerCapture?.(e.pointerId);
      } catch {
        // Synthetic or detached pointers may throw on setPointerCapture
      }
      if (activePointersRef.current.size >= 2) {
        cancelActiveDrag();
        beginPinchFromPointers();
        return true;
      }
      return false;
    },
    [beginPinchFromPointers, cancelActiveDrag, refreshSvgRect]
  );

  const startNodeDrag = useCallback(
    (
      e: React.PointerEvent<SVGGElement>,
      nodeId: string,
      mode: "move-friend" | "connect-item"
    ) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.stopPropagation();
      if (registerPointerDown(e)) return;
      setHoveredNodeId(null);
      dragRef.current = {
        active: true,
        mode,
        nodeId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: panRef.current.x,
        startPanY: panRef.current.y,
        moved: false,
        simReheated: false,
        hoverFriendId: null,
        aboutToClear: false,
      };
    },
    [registerPointerDown]
  );

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.target !== svgRef.current) return;
    if (registerPointerDown(e)) return;
    if (selectedItemId) onSelectItem(null);
    if (spotlightFriendId) setSpotlightFriendId(null);
    setHoveredNodeId(null);
    dragRef.current = {
      active: true,
      mode: "pan",
      nodeId: null,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: panRef.current.x,
      startPanY: panRef.current.y,
      moved: false,
      simReheated: false,
      hoverFriendId: null,
      aboutToClear: false,
    };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    const pinch = pinchRef.current;
    if (pinch?.active && activePointersRef.current.size >= 2) {
      const [p1, p2] = Array.from(activePointersRef.current.values());
      const rect = svgRectRef.current ?? refreshSvgRect();
      const offsetLeft = rect?.left ?? 0;
      const offsetTop = rect?.top ?? 0;
      const dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      const scale = dist / pinch.startDist;
      const nextZoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, pinch.startZoom * scale)
      );
      const midX = (p1.x + p2.x) / 2 - offsetLeft;
      const midY = (p1.y + p2.y) / 2 - offsetTop;
      const vx = (pinch.startMidX - pinch.startPanX) / pinch.startZoom;
      const vy = (pinch.startMidY - pinch.startPanY) / pinch.startZoom;
      applyViewportTransform(
        {
          x: midX - vx * nextZoom,
          y: midY - vy * nextZoom,
        },
        nextZoom
      );
      return;
    }

    const drag = dragRef.current;
    if (!drag.active) return;

    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      setSvgDragging(true);
    }

    if (drag.mode === "pan") {
      applyViewportTransform(
        { x: drag.startPanX + dx, y: drag.startPanY + dy },
        zoomRef.current
      );
      return;
    }

    const pt = clientToVirtual(e.clientX, e.clientY);

    if (drag.mode === "move-friend" && drag.nodeId) {
      const node = simNodeByIdRef.current.get(drag.nodeId);
      if (node) {
        node.fx = pt.x;
        node.fy = pt.y;
        node.x = pt.x;
        node.y = pt.y;
        if (!drag.simReheated) {
          drag.simReheated = true;
          simulationRef.current?.alphaTarget(0.15).restart();
        }
        paintGraphDom(false);
      }
      return;
    }

    if (drag.mode === "connect-item" && drag.nodeId && drag.moved) {
      const src = simNodeByIdRef.current.get(drag.nodeId);
      if (!src || src.x === undefined || src.y === undefined) return;

      let closestId: string | null = null;
      let closestPt: { x: number; y: number } | null = null;
      let minDist = 110;

      for (const n of simNodesRef.current) {
        if (n.type !== "participant" || n.x === undefined || n.y === undefined) {
          continue;
        }
        const d = Math.hypot(n.x - pt.x, n.y - pt.y);
        if (d < minDist) {
          minDist = d;
          closestId = n.id;
          closestPt = { x: n.x, y: n.y };
        }
      }

      if (closestId !== drag.hoverFriendId) {
        drag.hoverFriendId = closestId;
        setHoveredFriendId(closestId);
      }

      const existing = bill.tethers.find((th) => th.itemId === drag.nodeId);
      const hasLinks = Boolean(existing && existing.participantIds.length > 0);
      let farFromAll = true;
      for (const n of simNodesRef.current) {
        if (n.type === "participant" && n.x !== undefined && n.y !== undefined) {
          if (Math.hypot(n.x - pt.x, n.y - pt.y) < 270) {
            farFromAll = false;
            break;
          }
        }
      }
      const nextClear = hasLinks && farFromAll && !closestId;
      if (nextClear !== drag.aboutToClear) {
        drag.aboutToClear = nextClear;
        setClearingItemId(nextClear ? drag.nodeId : null);
      }

      const endX = closestPt
        ? closestPt.x
        : pt.x;
      const endY = closestPt ? closestPt.y : pt.y;
      if (previewPathRef.current) {
        const startX = endX <= src.x ? src.x - src.hw : src.x + src.hw;
        const { d } = buildBezierCurve(startX, src.y, endX, endY);
        previewPathRef.current.setAttribute("d", d);
        previewPathRef.current.setAttribute(
          "stroke",
          closestId ? "#2E8B67" : nextClear ? "#B42318" : "#E85D3F"
        );
        previewPathRef.current.style.opacity = "1";
      }
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    activePointersRef.current.delete(e.pointerId);

    if (pinchRef.current?.active) {
      if (activePointersRef.current.size >= 2) {
        beginPinchFromPointers();
      } else {
        pinchRef.current = null;
        const remaining = Array.from(activePointersRef.current.values())[0];
        if (remaining) {
          dragRef.current = {
            active: true,
            mode: "pan",
            nodeId: null,
            startClientX: remaining.x,
            startClientY: remaining.y,
            startPanX: panRef.current.x,
            startPanY: panRef.current.y,
            moved: true,
            simReheated: false,
            hoverFriendId: null,
            aboutToClear: false,
          };
          setSvgDragging(true);
        } else {
          cancelActiveDrag();
        }
      }
      return;
    }

    const drag = dragRef.current;
    if (!drag.active) return;

    if (previewPathRef.current) {
      previewPathRef.current.setAttribute("d", "");
      previewPathRef.current.style.opacity = "0";
    }

    if (drag.mode === "move-friend" && drag.nodeId) {
      const node = simNodeByIdRef.current.get(drag.nodeId);
      if (node) {
        node.fx = null;
        node.fy = null;
      }
      simulationRef.current?.alphaTarget(0);
      if (!drag.moved) {
        const nextId = spotlightFriendId === drag.nodeId ? null : drag.nodeId;
        setSpotlightFriendId(nextId);
        if (nextId && selectedItemId) onSelectItem(null);
      }
    }

    if (drag.mode === "connect-item" && drag.nodeId) {
      if (!drag.moved) {
        const nextItemId = selectedItemId === drag.nodeId ? null : drag.nodeId;
        if (nextItemId && spotlightFriendId) setSpotlightFriendId(null);
        onSelectItem(nextItemId);
      } else if (drag.hoverFriendId) {
        onAddTether(drag.nodeId, drag.hoverFriendId);
      } else if (drag.aboutToClear) {
        onClearItemTethers(drag.nodeId);
      }
    }

    dragRef.current = createIdleDragState();
    setSvgDragging(false);
    setHoveredFriendId(null);
    setClearingItemId(null);
  };

  const isAboutToClear = clearingItemId !== null;
  const activeSpotlightId = bill.participants.some((p) => p.id === spotlightFriendId)
    ? spotlightFriendId
    : null;

  const participantById = useMemo(
    () => new Map(bill.participants.map((p) => [p.id, p])),
    [bill.participants]
  );
  const validParticipantIds = useMemo(
    () => new Set(bill.participants.map((p) => p.id)),
    [bill.participants]
  );
  const tetherByItemId = useMemo(
    () => new Map(bill.tethers.map((th) => [th.itemId, th])),
    [bill.tethers]
  );
  const itemIdsSet = useMemo(
    () => new Set(bill.items.map((i) => i.id)),
    [bill.items]
  );

  const { itemAssignedCountMap, totalLinks, spotlightItemCount } = useMemo(() => {
    const counts = new Map<string, number>();
    let total = 0;
    let spotCount = 0;
    for (const tether of bill.tethers) {
      if (!itemIdsSet.has(tether.itemId)) continue;
      const validIds = Array.from(
        new Set(tether.participantIds.filter((pid) => validParticipantIds.has(pid)))
      );
      counts.set(tether.itemId, validIds.length);
      total += validIds.length;
      if (activeSpotlightId && validIds.includes(activeSpotlightId)) {
        spotCount += 1;
      }
    }
    return {
      itemAssignedCountMap: counts,
      totalLinks: total,
      spotlightItemCount: spotCount,
    };
  }, [bill.tethers, itemIdsSet, validParticipantIds, activeSpotlightId]);

  const selectedItem = bill.items.find((i) => i.id === selectedItemId) ?? null;
  const selectedAssignedIds = useMemo(
    () =>
      new Set(
        selectedItem ? (tetherByItemId.get(selectedItem.id)?.participantIds ?? []) : []
      ),
    [selectedItem, tetherByItemId]
  );

  const registerLinkEl = useCallback(
    <K extends keyof LinkElements>(
      linkId: string,
      key: K,
      el: LinkElements[K] | null
    ) => {
      if (!el) {
        const entry = linkElsRef.current.get(linkId);
        if (!entry) return;
        delete entry[key];
        if (!entry.path && !entry.hit && !entry.beadGroup) {
          linkElsRef.current.delete(linkId);
        }
        return;
      }
      const entry = linkElsRef.current.get(linkId) ?? {};
      entry[key] = el;
      linkElsRef.current.set(linkId, entry);
    },
    []
  );

  const registerNodeEl = useCallback((nodeId: string, el: SVGGElement | null) => {
    if (!el) {
      nodeElsRef.current.delete(nodeId);
      return;
    }
    nodeElsRef.current.set(nodeId, el);
    const node = simNodeByIdRef.current.get(nodeId);
    if (node && node.x !== undefined && node.y !== undefined) {
      el.setAttribute(
        "transform",
        `translate(${node.x.toFixed(1)}, ${node.y.toFixed(1)})`
      );
    }
  }, []);

  const toggleSpotlight = useCallback(
    (participantId: string) => {
      setSpotlightFriendId((prev) => {
        const next = prev === participantId ? null : participantId;
        if (next) onSelectItem(null);
        return next;
      });
    },
    [onSelectItem]
  );

  const handleHoverNode = useCallback((nodeId: string | null) => {
    if (dragRef.current.active || pinchRef.current?.active) return;
    setHoveredNodeId(nodeId);
  }, []);

  const clearLinksLabel = t("clear_links_btn");

  return (
    <div
      ref={containerRef}
      className="krum-canvas-pane krum-canvas-bg"
      style={{ border: "1px solid var(--krum-border)" }}
    >
      {/* Top Floating Bar (hidden when empty to reduce noise) */}
      {!isCanvasEmpty && (
        <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
            {split.isSplitComplete ? (
              <div
                className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap"
                style={{
                  background: "var(--krum-success-bg)",
                  color: "var(--krum-success-fg)",
                  border:
                    "1px solid color-mix(in srgb, var(--krum-success-fg) 18%, transparent)",
                  boxShadow: "var(--krum-shadow)",
                }}
              >
                <Check className="size-3.5 shrink-0" />
                <span className={onGoToRecap ? "" : "pr-1.5"}>
                  {t("split_status_complete")}
                </span>
                {onGoToRecap && (
                  <button
                    type="button"
                    onClick={onGoToRecap}
                    className="ml-1 px-2.5 py-1 rounded-full border-0 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    style={{
                      background: "var(--krum-success-fg)",
                      color: "#FFFFFF",
                    }}
                  >
                    <span>{t("canvas_view_recap")}</span>
                    <ArrowRight className="size-3" />
                  </button>
                )}
              </div>
            ) : hasOnlyFriends ? (
              <div
                className="krum-card inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
                style={{
                  borderRadius: 9999,
                  color: "var(--krum-ink)",
                }}
              >
                <Users className="size-3.5 shrink-0" style={{ color: "var(--krum-muted)" }} />
                <span>{t("canvas_ready_friends", { count: bill.participants.length })}</span>
              </div>
            ) : (
              <div
                className="krum-card inline-flex items-center gap-1.5 p-1 text-xs"
                style={{ borderRadius: 9999 }}
              >
                <span
                  className="px-2.5 py-1 rounded-full font-semibold whitespace-nowrap"
                  style={{
                    background: "var(--krum-warn-bg)",
                    color: "var(--krum-warn-fg)",
                  }}
                >
                  {t("split_status_partial", { count: split.unassignedItemCount })}
                </span>
                {split.unassignedItemCount > 0 && bill.participants.length > 0 && (
                  <button
                    type="button"
                    onClick={onSplitUnassignedItems}
                    className="krum-chip inline-flex items-center gap-1 px-2.5 py-1 rounded-full"
                    style={{
                      borderColor: "var(--krum-accent)",
                      color: "var(--krum-accent)",
                      background: "var(--krum-accent-soft)",
                    }}
                  >
                    <Users className="size-3" />
                    <span>{t("split_unassigned_btn")}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={handleArrange}
              aria-label={t("arrange_btn")}
              title={t("arrange_btn")}
              className="krum-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
            >
              <RotateCcw className="size-3.5" />
              <span className="hidden sm:inline">{t("arrange_btn")}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true);
                  if (confirmClearTimerRef.current !== null) {
                    window.clearTimeout(confirmClearTimerRef.current);
                  }
                  confirmClearTimerRef.current = window.setTimeout(() => {
                    setConfirmClear(false);
                    confirmClearTimerRef.current = null;
                  }, 3000);
                } else {
                  if (confirmClearTimerRef.current !== null) {
                    window.clearTimeout(confirmClearTimerRef.current);
                    confirmClearTimerRef.current = null;
                  }
                  setConfirmClear(false);
                  onSelectItem(null);
                  setSpotlightFriendId(null);
                  onClearActiveBill();
                }
              }}
              aria-label={confirmClear ? t("reset_confirm_short") : t("clear_bill")}
              title={confirmClear ? t("reset_confirm_short") : t("clear_bill")}
              className="krum-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
              style={
                confirmClear
                  ? {
                      background: "var(--krum-danger-bg)",
                      color: "var(--krum-danger-fg)",
                      borderColor: "transparent",
                    }
                  : undefined
              }
            >
              <Trash2 className="size-3.5" />
              <span className="hidden sm:inline">
                {confirmClear ? t("reset_confirm_short") : t("clear_bill")}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Zoom + Fit View Controls (hidden when empty) */}
      {!isCanvasEmpty && (
        <div
          className="absolute top-16 right-3 z-20 krum-card p-1 flex flex-col items-center gap-0.5"
          style={{ borderRadius: 16 }}
        >
          <button
            type="button"
            onClick={() => zoomStep(1.18)}
            className="w-8 h-8 rounded-xl bg-transparent border-0 cursor-pointer inline-flex items-center justify-center hover:bg-black/5"
            aria-label={t("zoom_in")}
            title={t("zoom_in")}
          >
            <Plus className="size-4" />
          </button>
          <span
            ref={zoomLabelRef}
            className="krum-mono text-[11px] font-semibold py-0.5 select-none"
            style={{ color: "var(--krum-muted)" }}
          />
          <button
            type="button"
            onClick={() => zoomStep(1 / 1.18)}
            className="w-8 h-8 rounded-xl bg-transparent border-0 cursor-pointer inline-flex items-center justify-center hover:bg-black/5"
            aria-label={t("zoom_out")}
            title={t("zoom_out")}
          >
            <Minus className="size-4" />
          </button>
          <span
            className="w-5 h-px my-0.5"
            style={{ background: "var(--krum-border)" }}
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={() => fitToView()}
            className="w-8 h-8 rounded-xl bg-transparent border-0 cursor-pointer inline-flex items-center justify-center hover:bg-black/5"
            aria-label={t("fit_view")}
            title={t("fit_view")}
          >
            <Maximize2 className="size-3.5" />
          </button>
        </div>
      )}

      {/* Guided Empty Canvas Onboarding */}
      {isCanvasEmpty && (
        <CanvasEmptyOnboarding
          onStartAddItem={onStartAddItem}
          onStartAddCrew={onStartAddCrew}
          onLoadSampleBill={onLoadSampleBill}
        />
      )}

      {/* Interactive SVG Canvas */}
      <svg
        ref={svgRef}
        className="w-full h-full block cursor-grab active:cursor-grabbing krum-canvas-svg"
        role="application"
        aria-label={t("canvas_aria")}
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerCancel={handleSvgPointerUp}
        onLostPointerCapture={handleSvgPointerUp}
      >
        <g ref={viewportRef} data-viewport="true">
          <CanvasTethersLayer
            tethers={bill.tethers}
            participantById={participantById}
            itemIdsSet={itemIdsSet}
            clearingItemId={clearingItemId}
            activeSpotlightId={activeSpotlightId}
            selectedItemId={selectedItemId}
            totalLinks={totalLinks}
            participantCount={bill.participants.length}
            itemAssignedCountMap={itemAssignedCountMap}
            hoveredNodeId={hoveredNodeId}
            clearLinksLabel={clearLinksLabel}
            registerLinkEl={registerLinkEl}
            onToggleTether={onToggleTether}
          />

          {/* Drag Preview Curve */}
          <path
            ref={previewPathRef}
            fill="none"
            stroke="#E85D3F"
            strokeWidth={2.4}
            strokeDasharray="6 5"
            strokeLinecap="round"
            style={{ opacity: 0, pointerEvents: "none" }}
          />

          <CanvasItemsLayer
            items={bill.items}
            participants={bill.participants}
            tetherByItemId={tetherByItemId}
            selectedItemId={selectedItemId}
            activeSpotlightId={activeSpotlightId}
            registerNodeEl={registerNodeEl}
            onStartNodeDrag={startNodeDrag}
            onHoverNode={handleHoverNode}
            onClearItemTethers={onClearItemTethers}
            onSelectItem={onSelectItem}
          />

          <CanvasFriendsLayer
            participants={bill.participants}
            individualTotals={split.individualTotals}
            badges={split.badges}
            hoveredFriendId={hoveredFriendId}
            activeSpotlightId={activeSpotlightId}
            selectedItemId={selectedItemId}
            selectedAssignedIds={selectedAssignedIds}
            registerNodeEl={registerNodeEl}
            onStartNodeDrag={startNodeDrag}
            onHoverNode={handleHoverNode}
            onToggleSpotlight={toggleSpotlight}
          />
        </g>
      </svg>

      {/* Bottom-left Quick Assign Dock OR Spotlight / Next-Step / Hint Pill */}
      {selectedItem ? (
        <QuickAssignDock
          bill={bill}
          item={selectedItem}
          assignedIds={selectedAssignedIds}
          onClose={() => onSelectItem(null)}
          onToggleTether={onToggleTether}
          onSplitItemWithAll={onSplitItemWithAll}
          onClearItemTethers={onClearItemTethers}
          onGoToCrew={onStartAddCrew}
        />
      ) : activeSpotlightId ? (
        <div className="absolute bottom-3 left-3 z-20 max-w-[min(460px,calc(100%-24px))]">
          <div
            className="krum-card px-3.5 py-2 flex items-center gap-2 text-xs"
            style={{
              borderRadius: 9999,
              borderColor: participantById.get(activeSpotlightId)?.color,
            }}
          >
            <span>{participantById.get(activeSpotlightId)?.emoji}</span>
            <span className="font-bold">
              {participantById.get(activeSpotlightId)?.name}
            </span>
            <span style={{ color: "var(--krum-muted)" }}>
              · {t("spotlight_item_count", { count: spotlightItemCount })} ·
            </span>
            <span className="krum-mono font-bold">
              {formatRupiah(split.individualTotals[activeSpotlightId] ?? 0)}
            </span>
            <button
              type="button"
              onClick={() => setSpotlightFriendId(null)}
              className="bg-transparent border-0 p-0.5 cursor-pointer shrink-0 opacity-70 hover:opacity-100"
              aria-label={t("spotlight_clear")}
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>
      ) : isCanvasEmpty ? null : hasOnlyItems && onStartAddCrew ? (
        <CanvasNextStepBanner
          mode="need-crew"
          count={bill.items.length}
          onAction={onStartAddCrew}
        />
      ) : hasOnlyFriends && onStartAddItem ? (
        <CanvasNextStepBanner
          mode="need-items"
          count={bill.participants.length}
          onAction={onStartAddItem}
        />
      ) : (
        (showHint || isAboutToClear) && (
          <div className="absolute bottom-3 left-3 z-20 max-w-[min(460px,calc(100%-24px))]">
            <div
              className="krum-card px-3.5 py-2 flex items-center gap-2 text-xs"
              style={{
                borderRadius: 9999,
                color: isAboutToClear
                  ? "var(--krum-danger-fg)"
                  : "var(--krum-muted)",
                background: isAboutToClear
                  ? "var(--krum-danger-bg)"
                  : "var(--krum-surface)",
              }}
            >
              {isAboutToClear ? (
                <Trash2 className="size-3.5 shrink-0" />
              ) : (
                <Info className="size-3.5 shrink-0" />
              )}
              <span>
                {isAboutToClear ? t("canvas_release_clear") : t("canvas_hint")}
              </span>
              {!isAboutToClear && (
                <button
                  type="button"
                  onClick={() => setShowHint(false)}
                  className="bg-transparent border-0 p-0.5 cursor-pointer shrink-0 opacity-70 hover:opacity-100"
                  aria-label="Dismiss hint"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
