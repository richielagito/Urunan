import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import * as d3 from "d3-force";
import {
  Plus,
  Minus,
  RotateCcw,
  Maximize2,
  Trash2,
  X,
  Info,
  Sparkles,
  Users,
  Check,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BillSession, SplitCalculation } from "@/types/bill";
import { formatRupiah, inferItemEmoji } from "@/lib/format";
import QuickAssignDock from "@/components/QuickAssignDock";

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
}

interface SimNode extends d3.SimulationNodeDatum {
  id: string;
  type: "participant" | "item";
  radius: number;
  hw: number;
  hh: number;
}

interface SimLink extends d3.SimulationLinkDatum<SimNode> {
  id: string;
  itemId: string;
  participantId: string;
  source: string | SimNode;
  target: string | SimNode;
}

interface LinkElements {
  path: SVGPathElement;
  hit: SVGPathElement;
  bead: SVGCircleElement;
  beadHit: SVGCircleElement;
}

interface GestureEventLike extends UIEvent {
  scale: number;
  clientX: number;
  clientY: number;
}

const VIRTUAL_CENTER = 1000;
const ITEM_WIDTH = 176;
const ITEM_HEIGHT = 48;
const FRIEND_MIN_WIDTH = 144;
const FRIEND_HEIGHT = 58;
const MIN_ZOOM = 0.35;
const MAX_ZOOM = 2.5;
const FIT_MAX_ZOOM = 1.05;

function getParticipantPillWidth(name: string, totalLabel: string): number {
  return Math.max(
    FRIEND_MIN_WIDTH,
    Math.max(name.length, totalLabel.length) * 8 + 68
  );
}

function resolvePillOverlaps(nodes: SimNode[], iterations = 8) {
  const padX = 14;
  const padY = 12;
  for (let iter = 0; iter < iterations; iter += 1) {
    let moved = false;
    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      if (a.x === undefined || a.y === undefined) continue;
      for (let j = i + 1; j < nodes.length; j += 1) {
        const b = nodes[j];
        if (b.x === undefined || b.y === undefined) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minX = a.hw + b.hw + padX;
        const minY = a.hh + b.hh + padY;
        const overlapX = minX - Math.abs(dx);
        const overlapY = minY - Math.abs(dy);
        if (overlapX > 0 && overlapY > 0) {
          moved = true;
          const aPinned = a.fx != null && a.fy != null;
          const bPinned = b.fx != null && b.fy != null;
          if (overlapX < overlapY) {
            const sign = dx === 0 ? (a.id < b.id ? 1 : -1) : Math.sign(dx);
            if (aPinned && !bPinned) {
              b.x += sign * overlapX;
            } else if (bPinned && !aPinned) {
              a.x -= sign * overlapX;
            } else if (!aPinned && !bPinned) {
              a.x -= sign * (overlapX / 2);
              b.x += sign * (overlapX / 2);
            }
          } else {
            const sign = dy === 0 ? (a.id < b.id ? 1 : -1) : Math.sign(dy);
            if (aPinned && !bPinned) {
              b.y += sign * overlapY;
            } else if (bPinned && !aPinned) {
              a.y -= sign * overlapY;
            } else if (!aPinned && !bPinned) {
              a.y -= sign * (overlapY / 2);
              b.y += sign * (overlapY / 2);
            }
          }
        }
      }
    }
    if (!moved) break;
  }
}

function buildBezierCurve(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { d: string; mx: number; my: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;
  const bow = Math.min(28, dist * 0.13) * (y1 < y2 ? 1 : -1);
  const c1x = x1 + dx * 0.35 + nx * bow * 0.55;
  const c1y = y1 + dy * 0.35 + ny * bow * 0.55;
  const c2x = x1 + dx * 0.65 + nx * bow * 0.55;
  const c2y = y1 + dy * 0.65 + ny * bow * 0.55;
  const mx = 0.125 * x1 + 0.375 * c1x + 0.375 * c2x + 0.125 * x2;
  const my = 0.125 * y1 + 0.375 * c1y + 0.375 * c2y + 0.125 * y2;
  return {
    d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    mx,
    my,
  };
}

function getParticipantDefaultPos(index: number, total: number, isNarrow: boolean) {
  const rx = isNarrow ? 220 : 265;
  const ry = isNarrow ? 185 : 210;
  const angle = -Math.PI * 0.68 + (index / Math.max(1, total)) * Math.PI * 2;
  return {
    x: VIRTUAL_CENTER + Math.cos(angle) * rx,
    y: VIRTUAL_CENTER + Math.sin(angle) * ry,
  };
}

function getItemDefaultPos(index: number, total: number) {
  const spread = (index - (total - 1) / 2) * 78;
  return {
    x: VIRTUAL_CENTER + (index % 2 === 0 ? -12 : 12),
    y: VIRTUAL_CENTER + spread,
  };
}

function clampNode(node: SimNode) {
  if (node.x !== undefined && node.y !== undefined) {
    node.x = Math.max(VIRTUAL_CENTER - 420, Math.min(VIRTUAL_CENTER + 420, node.x));
    node.y = Math.max(VIRTUAL_CENTER - 320, Math.min(VIRTUAL_CENTER + 320, node.y));
  }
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
}: PhysicsCanvasProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const previewPathRef = useRef<SVGPathElement>(null);

  const nodeElsRef = useRef<Map<string, SVGGElement>>(new Map());
  const linkElsRef = useRef<Map<string, Partial<LinkElements>>>(new Map());

  const simulationRef = useRef<d3.Simulation<SimNode, SimLink> | null>(null);
  const simNodesRef = useRef<SimNode[]>([]);
  const simLinksRef = useRef<SimLink[]>([]);
  const prevPositionsRef = useRef<
    Map<string, { x: number; y: number; vx: number; vy: number }>
  >(new Map());
  const lastBillIdRef = useRef<string | null>(null);
  const wasVisibleRef = useRef(false);
  const prevFitWidthRef = useRef(0);

  // Start at 0x0 so we wait for real ResizeObserver dimensions before fitting
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(0.9);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const [showHint, setShowHint] = useState(true);
  const [hoveredFriendId, setHoveredFriendId] = useState<string | null>(null);
  const [spotlightFriendId, setSpotlightFriendId] = useState<string | null>(null);
  const [clearingItemId, setClearingItemId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  const dimsRef = useRef(dimensions);

  useEffect(() => {
    zoomRef.current = zoom;
    panRef.current = pan;
    dimsRef.current = dimensions;
  }, [zoom, pan, dimensions]);

  const dragRef = useRef<{
    active: boolean;
    mode: "pan" | "move-friend" | "connect-item";
    nodeId: string | null;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
    hoverFriendId: string | null;
    aboutToClear: boolean;
  }>({
    active: false,
    mode: "pan",
    nodeId: null,
    startClientX: 0,
    startClientY: 0,
    startPanX: 0,
    startPanY: 0,
    moved: false,
    hoverFriendId: null,
    aboutToClear: false,
  });

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
    startPanX: number;
    startPanY: number;
    startMidX: number;
    startMidY: number;
  } | null>(null);

  // Measure canvas cleanly with ResizeObserver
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
    };
    measure();

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Direct DOM position paint — zero React re-renders per physics tick
  const paintGraphDom = useCallback(() => {
    const nodeMap = new Map<string, SimNode>();
    for (const n of simNodesRef.current) {
      nodeMap.set(n.id, n);
      const el = nodeElsRef.current.get(n.id);
      if (el && n.x !== undefined && n.y !== undefined) {
        el.setAttribute("transform", `translate(${n.x.toFixed(1)}, ${n.y.toFixed(1)})`);
      }
    }

    for (const link of simLinksRef.current) {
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
      const { d, mx, my } = buildBezierCurve(
        itemNode.x,
        itemNode.y,
        partNode.x,
        partNode.y
      );
      refs.path?.setAttribute("d", d);
      refs.hit?.setAttribute("d", d);
      refs.bead?.setAttribute("cx", mx.toFixed(1));
      refs.bead?.setAttribute("cy", my.toFixed(1));
      refs.beadHit?.setAttribute("cx", mx.toFixed(1));
      refs.beadHit?.setAttribute("cy", my.toFixed(1));
    }
  }, []);

  // Compute exact bounding box around all nodes and center inside safe viewport area
  const fitToView = useCallback((w?: number, h?: number) => {
    const width = w ?? dimsRef.current.width;
    const height = h ?? dimsRef.current.height;
    if (width <= 0 || height <= 0) return;
    prevFitWidthRef.current = width;

    const nodes = simNodesRef.current;
    if (nodes.length === 0) {
      setZoom(0.95);
      setPan({
        x: width / 2 - VIRTUAL_CENTER * 0.95,
        y: height / 2 - VIRTUAL_CENTER * 0.95,
      });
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
    const padTop = isNarrow ? 64 : 66;
    const padBottom = isNarrow ? 72 : 76;
    const padLeft = isNarrow ? 16 : 24;
    const padRight = isNarrow ? 20 : 58;

    const safeW = Math.max(120, width - padLeft - padRight);
    const safeH = Math.max(120, height - padTop - padBottom);
    const boxW = Math.max(180, maxX - minX + 24);
    const boxH = Math.max(140, maxY - minY + 24);

    const nextZoom = Math.max(
      MIN_ZOOM,
      Math.min(FIT_MAX_ZOOM, Math.min(safeW / boxW, safeH / boxH))
    );
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    const safeCenterX = padLeft + safeW / 2;
    const safeCenterY = padTop + safeH / 2;

    setZoom(nextZoom);
    setPan({
      x: safeCenterX - midX * nextZoom,
      y: safeCenterY - midY * nextZoom,
    });
  }, []);

  // Build / refresh d3-force simulation when graph topology changes
  useEffect(() => {
    const isBillSwitch = lastBillIdRef.current !== bill.id;
    if (isBillSwitch) {
      prevPositionsRef.current.clear();
      lastBillIdRef.current = bill.id;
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

    const isNarrow = dimensions.width > 0 && dimensions.width < 640;
    const orbitR = isNarrow ? 205 : 245;
    const nextNodes: SimNode[] = [];
    let hasUncachedNode = isBillSwitch;

    bill.participants.forEach((p, idx) => {
      const def = getParticipantDefaultPos(idx, bill.participants.length, isNarrow);
      const prev = prevPositionsRef.current.get(p.id);
      const estWidth = Math.max(
        FRIEND_MIN_WIDTH,
        Math.max(p.name.length, 10) * 8 + 68
      );
      if (!prev) hasUncachedNode = true;
      nextNodes.push({
        id: p.id,
        type: "participant",
        radius: 74,
        hw: estWidth / 2,
        hh: FRIEND_HEIGHT / 2,
        x: prev?.x ?? def.x,
        y: prev?.y ?? def.y,
        vx: prev?.vx ?? 0,
        vy: prev?.vy ?? 0,
      });
    });

    bill.items.forEach((item, idx) => {
      const def = getItemDefaultPos(idx, bill.items.length);
      const prev = prevPositionsRef.current.get(item.id);
      if (!prev) hasUncachedNode = true;
      nextNodes.push({
        id: item.id,
        type: "item",
        radius: 66,
        hw: ITEM_WIDTH / 2,
        hh: ITEM_HEIGHT / 2,
        x: prev?.x ?? def.x,
        y: prev?.y ?? def.y,
        vx: prev?.vx ?? 0,
        vy: prev?.vy ?? 0,
      });
    });

    const validPartIds = new Set(bill.participants.map((p) => p.id));
    const validItemIds = new Set(bill.items.map((i) => i.id));
    const nextLinks: SimLink[] = [];

    for (const tether of bill.tethers) {
      if (!validItemIds.has(tether.itemId)) continue;
      for (const pid of tether.participantIds) {
        if (!validPartIds.has(pid)) continue;
        nextLinks.push({
          id: `${tether.itemId}::${pid}`,
          itemId: tether.itemId,
          participantId: pid,
          source: tether.itemId,
          target: pid,
        });
      }
    }

    simNodesRef.current = nextNodes;
    simLinksRef.current = nextLinks;

    if (simulationRef.current) {
      simulationRef.current.stop();
    }

    const sim = d3
      .forceSimulation<SimNode>(nextNodes)
      .velocityDecay(0.28)
      .alphaDecay(0.032)
      .force("center", d3.forceCenter(VIRTUAL_CENTER, VIRTUAL_CENTER).strength(0.035))
      .force(
        "collide",
        d3
          .forceCollide<SimNode>()
          .radius((d) => d.radius + 16)
          .strength(0.7)
          .iterations(3)
      )
      .force(
        "charge",
        d3.forceManyBody<SimNode>().strength(-95).distanceMax(320)
      )
      .force(
        "link",
        d3
          .forceLink<SimNode, SimLink>(nextLinks)
          .id((d) => d.id)
          .distance(205)
          .strength(0.09)
      )
      .force(
        "radial",
        d3
          .forceRadial<SimNode>(orbitR, VIRTUAL_CENTER, VIRTUAL_CENTER)
          .strength((d) => (d.type === "participant" ? 0.04 : 0.008))
      );

    // Synchronously pre-settle on fresh bills and enforce exact rectangular pill separation
    if (isBillSwitch || (hasUncachedNode && nextNodes.length > 0)) {
      sim.stop();
      for (let i = 0; i < 60; i += 1) {
        sim.tick();
        resolvePillOverlaps(nextNodes, 4);
        for (const n of nextNodes) clampNode(n);
      }
      resolvePillOverlaps(nextNodes, 12);
      for (const n of nextNodes) clampNode(n);
      sim.alpha(0.03);
    }

    sim.on("tick", () => {
      resolvePillOverlaps(nextNodes, 4);
      for (const n of nextNodes) clampNode(n);
      paintGraphDom();
    });

    simulationRef.current = sim;
    paintGraphDom();

    let rafId: number | null = null;
    if (isBillSwitch && dimensions.width > 0 && dimensions.height > 0) {
      rafId = window.requestAnimationFrame(() => {
        fitToView(dimensions.width, dimensions.height);
      });
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      sim.on("tick", null);
      sim.stop();
    };
  }, [
    bill.id,
    bill.participants,
    bill.items,
    bill.tethers,
    dimensions.width,
    dimensions.height,
    paintGraphDom,
    fitToView,
  ]);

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
        paintGraphDom();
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

      const rect = svg.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const ratio = nextZoom / curZoom;
      const nextPan = {
        x: mx - (mx - curPan.x) * ratio,
        y: my - (my - curPan.y) * ratio,
      };

      zoomRef.current = nextZoom;
      panRef.current = nextPan;
      setPan(nextPan);
      setZoom(nextZoom);
    };

    let gestureBaseZoom = zoomRef.current;
    let gestureBasePan = panRef.current;
    let gestureAnchorX = 0;
    let gestureAnchorY = 0;

    const handleGestureStart = (rawEvent: Event) => {
      const e = rawEvent as GestureEventLike;
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      gestureBaseZoom = zoomRef.current;
      gestureBasePan = panRef.current;
      gestureAnchorX = (e.clientX || rect.left + rect.width / 2) - rect.left;
      gestureAnchorY = (e.clientY || rect.top + rect.height / 2) - rect.top;
    };

    const handleGestureChange = (rawEvent: Event) => {
      const e = rawEvent as GestureEventLike;
      e.preventDefault();
      const nextZoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, gestureBaseZoom * (e.scale || 1))
      );
      const ratio = nextZoom / gestureBaseZoom;
      const nextPan = {
        x: gestureAnchorX - (gestureAnchorX - gestureBasePan.x) * ratio,
        y: gestureAnchorY - (gestureAnchorY - gestureBasePan.y) * ratio,
      };
      zoomRef.current = nextZoom;
      panRef.current = nextPan;
      setPan(nextPan);
      setZoom(nextZoom);
    };

    const handleGestureEnd = (rawEvent: Event) => {
      rawEvent.preventDefault();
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
  }, []);

  const clientToVirtual = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: VIRTUAL_CENTER, y: VIRTUAL_CENTER };
    return {
      x: (clientX - rect.left - panRef.current.x) / zoomRef.current,
      y: (clientY - rect.top - panRef.current.y) / zoomRef.current,
    };
  };

  const handleArrange = () => {
    const isNarrow = dimensions.width > 0 && dimensions.width < 640;
    const nodeMap = new Map(simNodesRef.current.map((n) => [n.id, n]));
    bill.participants.forEach((p, idx) => {
      const node = nodeMap.get(p.id);
      if (!node) return;
      const def = getParticipantDefaultPos(idx, bill.participants.length, isNarrow);
      node.x = def.x;
      node.y = def.y;
      node.vx = 0;
      node.vy = 0;
    });
    bill.items.forEach((item, idx) => {
      const node = nodeMap.get(item.id);
      if (!node) return;
      const def = getItemDefaultPos(idx, bill.items.length);
      node.x = def.x;
      node.y = def.y;
      node.vx = 0;
      node.vy = 0;
    });
    const sim = simulationRef.current;
    if (sim) {
      sim.stop();
      sim.alpha(0.6);
      for (let i = 0; i < 50; i += 1) {
        sim.tick();
        resolvePillOverlaps(simNodesRef.current, 4);
        for (const n of simNodesRef.current) clampNode(n);
      }
      resolvePillOverlaps(simNodesRef.current, 12);
      for (const n of simNodesRef.current) clampNode(n);
    }
    paintGraphDom();
    fitToView();
  };

  const zoomStep = (multiplier: number) => {
    const curZoom = zoomRef.current;
    const curPan = panRef.current;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, curZoom * multiplier));
    const cx = dimensions.width / 2;
    const cy = dimensions.height / 2;
    const ratio = nextZoom / curZoom;
    const nextPan = {
      x: cx - (cx - curPan.x) * ratio,
      y: cy - (cy - curPan.y) * ratio,
    };
    zoomRef.current = nextZoom;
    panRef.current = nextPan;
    setPan(nextPan);
    setZoom(nextZoom);
  };

  const cancelActiveDrag = () => {
    const drag = dragRef.current;
    if (previewPathRef.current) {
      previewPathRef.current.setAttribute("d", "");
      previewPathRef.current.style.opacity = "0";
    }
    if (drag.mode === "move-friend" && drag.nodeId) {
      const node = simNodesRef.current.find((n) => n.id === drag.nodeId);
      if (node) {
        node.fx = null;
        node.fy = null;
      }
      simulationRef.current?.alphaTarget(0);
    }
    dragRef.current = {
      active: false,
      mode: "pan",
      nodeId: null,
      startClientX: 0,
      startClientY: 0,
      startPanX: 0,
      startPanY: 0,
      moved: false,
      hoverFriendId: null,
      aboutToClear: false,
    };
    setHoveredFriendId(null);
    setClearingItemId(null);
  };

  const beginPinchFromPointers = () => {
    const pts = Array.from(activePointersRef.current.values());
    if (pts.length < 2) return;
    const [p1, p2] = pts;
    const rect = svgRef.current?.getBoundingClientRect();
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
  };

  const registerPointerDown = (
    e: React.PointerEvent<Element>
  ): boolean => {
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
  };

  const startNodeDrag = (
    e: React.PointerEvent<SVGGElement>,
    nodeId: string,
    mode: "move-friend" | "connect-item"
  ) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.stopPropagation();
    if (registerPointerDown(e)) return;
    dragRef.current = {
      active: true,
      mode,
      nodeId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: panRef.current.x,
      startPanY: panRef.current.y,
      moved: false,
      hoverFriendId: null,
      aboutToClear: false,
    };
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.target !== svgRef.current) return;
    if (registerPointerDown(e)) return;
    if (selectedItemId) onSelectItem(null);
    if (spotlightFriendId) setSpotlightFriendId(null);
    dragRef.current = {
      active: true,
      mode: "pan",
      nodeId: null,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: panRef.current.x,
      startPanY: panRef.current.y,
      moved: false,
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
      const rect = svgRef.current?.getBoundingClientRect();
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
      const nextPan = {
        x: midX - vx * nextZoom,
        y: midY - vy * nextZoom,
      };
      zoomRef.current = nextZoom;
      panRef.current = nextPan;
      setZoom(nextZoom);
      setPan(nextPan);
      return;
    }

    const drag = dragRef.current;
    if (!drag.active) return;

    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;

    if (drag.mode === "pan") {
      const nextPan = { x: drag.startPanX + dx, y: drag.startPanY + dy };
      panRef.current = nextPan;
      setPan(nextPan);
      return;
    }

    const pt = clientToVirtual(e.clientX, e.clientY);

    if (drag.mode === "move-friend" && drag.nodeId) {
      const node = simNodesRef.current.find((n) => n.id === drag.nodeId);
      if (node) {
        node.fx = pt.x;
        node.fy = pt.y;
        simulationRef.current?.alphaTarget(0.22).restart();
      }
      return;
    }

    if (drag.mode === "connect-item" && drag.nodeId && drag.moved) {
      const src = simNodesRef.current.find((n) => n.id === drag.nodeId);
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

      const endX = closestPt ? closestPt.x : pt.x;
      const endY = closestPt ? closestPt.y : pt.y;
      if (previewPathRef.current) {
        const { d } = buildBezierCurve(src.x, src.y, endX, endY);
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
            hoverFriendId: null,
            aboutToClear: false,
          };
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
      const node = simNodesRef.current.find((n) => n.id === drag.nodeId);
      if (node) {
        node.fx = null;
        node.fy = null;
      }
      simulationRef.current?.alphaTarget(0);
      if (!drag.moved) {
        setSpotlightFriendId((prev) => (prev === drag.nodeId ? null : drag.nodeId));
      }
    }

    if (drag.mode === "connect-item" && drag.nodeId) {
      if (!drag.moved) {
        onSelectItem(selectedItemId === drag.nodeId ? null : drag.nodeId);
      } else if (drag.hoverFriendId) {
        onAddTether(drag.nodeId, drag.hoverFriendId);
      } else if (drag.aboutToClear) {
        onClearItemTethers(drag.nodeId);
      }
    }

    dragRef.current = {
      active: false,
      mode: "pan",
      nodeId: null,
      startClientX: 0,
      startClientY: 0,
      startPanX: 0,
      startPanY: 0,
      moved: false,
      hoverFriendId: null,
      aboutToClear: false,
    };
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
  const tetherByItemId = useMemo(
    () => new Map(bill.tethers.map((th) => [th.itemId, th])),
    [bill.tethers]
  );
  const itemIdsSet = useMemo(
    () => new Set(bill.items.map((i) => i.id)),
    [bill.items]
  );

  const selectedItem = bill.items.find((i) => i.id === selectedItemId) ?? null;
  const selectedAssignedIds = useMemo(
    () =>
      new Set(
        selectedItem ? (tetherByItemId.get(selectedItem.id)?.participantIds ?? []) : []
      ),
    [selectedItem, tetherByItemId]
  );

  const registerLinkEl = <K extends keyof LinkElements>(
    linkId: string,
    key: K,
    el: LinkElements[K] | null
  ) => {
    if (!el) return;
    const entry = linkElsRef.current.get(linkId) ?? {};
    entry[key] = el;
    linkElsRef.current.set(linkId, entry);
  };

  return (
    <div
      ref={containerRef}
      className="krum-canvas-pane krum-canvas-bg"
      style={{ border: "1px solid var(--krum-border)" }}
    >
      {/* Top Floating Bar */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          {split.isSplitComplete ? (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap"
              style={{
                background: "var(--krum-success-bg)",
                color: "var(--krum-success-fg)",
                border:
                  "1px solid color-mix(in srgb, var(--krum-success-fg) 18%, transparent)",
                boxShadow: "var(--krum-shadow)",
              }}
            >
              <Check className="size-3.5 shrink-0" />
              <span>{t("split_status_complete")}</span>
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
                window.setTimeout(() => setConfirmClear(false), 3000);
              } else {
                setConfirmClear(false);
                onSelectItem(null);
                setSpotlightFriendId(null);
                onClearActiveBill();
              }
            }}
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

      {/* Zoom + Fit View Controls */}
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
          className="krum-mono text-[11px] font-semibold py-0.5 select-none"
          style={{ color: "var(--krum-muted)" }}
        >
          {Math.round(zoom * 100)}%
        </span>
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

      {/* Empty Canvas Prompt */}
      {bill.items.length === 0 && bill.participants.length === 0 && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none px-6">
          <div className="krum-card p-6 text-center max-w-xs flex flex-col items-center gap-2">
            <Sparkles className="size-6" style={{ color: "var(--krum-accent)" }} />
            <p className="text-sm font-bold">{t("no_items_desc")}</p>
            <p className="text-xs" style={{ color: "var(--krum-muted)" }}>
              {t("no_crew_desc")}
            </p>
          </div>
        </div>
      )}

      {/* Interactive SVG Canvas */}
      <svg
        ref={svgRef}
        className="w-full h-full block cursor-grab active:cursor-grabbing"
        role="application"
        aria-label={t("canvas_aria")}
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerCancel={handleSvgPointerUp}
        onLostPointerCapture={handleSvgPointerUp}
      >
        <defs>
          <filter id="krum-pill-shadow" x="-20%" y="-25%" width="140%" height="165%">
            <feDropShadow
              dx="0"
              dy="6"
              stdDeviation="8"
              floodColor="#1A1A1A"
              floodOpacity="0.08"
            />
          </filter>
        </defs>

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Tethers Layer */}
          <g>
            {bill.tethers.flatMap((tether) =>
              tether.participantIds.map((pid) => {
                const participant = participantById.get(pid);
                if (!participant || !itemIdsSet.has(tether.itemId)) return null;
                const linkId = `${tether.itemId}::${pid}`;
                const isClearing = clearingItemId === tether.itemId;
                const isSpotlit = activeSpotlightId === pid;
                const isDimmed = Boolean(activeSpotlightId && !isSpotlit);

                return (
                  <g key={linkId}>
                    <path
                      ref={(el) => registerLinkEl(linkId, "hit", el)}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={20}
                      className="cursor-pointer"
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        onToggleTether(tether.itemId, pid);
                      }}
                    />
                    <path
                      ref={(el) => registerLinkEl(linkId, "path", el)}
                      fill="none"
                      stroke={isClearing ? "#B42318" : participant.color}
                      strokeWidth={isSpotlit ? 2.5 : 1.9}
                      strokeLinecap="round"
                      strokeOpacity={
                        isClearing ? 0.5 : isDimmed ? 0.12 : isSpotlit ? 0.88 : 0.58
                      }
                      pointerEvents="none"
                    />
                    <circle
                      ref={(el) => registerLinkEl(linkId, "bead", el)}
                      r={isSpotlit ? 5.5 : 4.5}
                      fill={isClearing ? "#B42318" : participant.color}
                      fillOpacity={isDimmed ? 0.2 : 1}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      pointerEvents="none"
                    />
                    {/* Clickable midpoint bead hit target for 1-tap unlink */}
                    <circle
                      ref={(el) => registerLinkEl(linkId, "beadHit", el)}
                      r={12}
                      fill="transparent"
                      className="cursor-pointer krum-bead-hit"
                      role="button"
                      tabIndex={0}
                      aria-label={`${participant.name} — ${t("clear_links_btn")}`}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleTether(tether.itemId, pid);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onToggleTether(tether.itemId, pid);
                        }
                      }}
                    >
                      <title>{participant.name}</title>
                    </circle>
                  </g>
                );
              })
            )}
          </g>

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

          {/* Item Pills */}
          <g>
            {bill.items.map((item) => {
              const isSelected = selectedItemId === item.id;
              const tether = tetherByItemId.get(item.id);
              const assignedSet = new Set(tether?.participantIds ?? []);
              const assigned = bill.participants.filter((p) => assignedSet.has(p.id));
              const isDimmed = Boolean(
                activeSpotlightId && !assignedSet.has(activeSpotlightId)
              );
              const shortName =
                item.name.length > 15 ? `${item.name.slice(0, 14)}…` : item.name;
              const priceLabel = formatRupiah(item.price * item.quantity);

              return (
                <g
                  key={item.id}
                  ref={(el) => {
                    if (el) nodeElsRef.current.set(item.id, el);
                    else nodeElsRef.current.delete(item.id);
                  }}
                  className="krum-node-item"
                  style={{
                    opacity: isDimmed ? 0.22 : 1,
                    transition: "opacity 160ms ease",
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${item.name} ${priceLabel}`}
                  onPointerDown={(e) => startNodeDrag(e, item.id, "connect-item")}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onClearItemTethers(item.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectItem(isSelected ? null : item.id);
                    }
                  }}
                >
                  <rect
                    className="krum-node-shell"
                    x={-ITEM_WIDTH / 2}
                    y={-ITEM_HEIGHT / 2}
                    width={ITEM_WIDTH}
                    height={ITEM_HEIGHT}
                    rx={18}
                    fill="#FFFFFF"
                    stroke={isSelected ? "#E85D3F" : "#E7E5DF"}
                    strokeWidth={isSelected ? 2.4 : 1.2}
                    filter="url(#krum-pill-shadow)"
                  />
                  <text
                    x={-ITEM_WIDTH / 2 + 18}
                    y={5}
                    fontSize="16"
                    textAnchor="middle"
                    pointerEvents="none"
                  >
                    {inferItemEmoji(item.name)}
                  </text>
                  <text
                    x={-ITEM_WIDTH / 2 + 34}
                    y={-3}
                    fontSize="12"
                    fontWeight="700"
                    fill="#1A1A1A"
                    pointerEvents="none"
                  >
                    {shortName}
                  </text>
                  <text
                    x={-ITEM_WIDTH / 2 + 34}
                    y={14}
                    fontSize="12"
                    fontWeight="600"
                    fill="#6D6C67"
                    style={{ fontFamily: "var(--font-mono)" }}
                    pointerEvents="none"
                  >
                    {priceLabel}
                  </text>

                  {assigned.slice(0, 3).map((p, idx) => (
                    <circle
                      key={p.id}
                      cx={ITEM_WIDTH / 2 - 14 - idx * 9}
                      cy={0}
                      r={4}
                      fill={p.color}
                      stroke="#FFFFFF"
                      strokeWidth={1.3}
                      pointerEvents="none"
                    />
                  ))}
                </g>
              );
            })}
          </g>

          {/* Friend Ceramic Stadium Pills */}
          <g>
            {bill.participants.map((p) => {
              const totalLabel = formatRupiah(split.individualTotals[p.id] ?? 0);
              const isHover = hoveredFriendId === p.id;
              const isSpotlit = activeSpotlightId === p.id;
              const isDimmed = Boolean(activeSpotlightId && !isSpotlit);
              const isSultan = split.badges[p.id]?.key === "sultan";
              const pillWidth = getParticipantPillWidth(p.name, totalLabel);

              return (
                <g
                  key={p.id}
                  ref={(el) => {
                    if (el) nodeElsRef.current.set(p.id, el);
                    else nodeElsRef.current.delete(p.id);
                  }}
                  className="krum-node-friend"
                  style={{
                    opacity: isDimmed ? 0.28 : 1,
                    transition: "opacity 160ms ease",
                  }}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSpotlit}
                  aria-label={`${p.name} ${totalLabel}`}
                  onPointerDown={(e) => startNodeDrag(e, p.id, "move-friend")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSpotlightFriendId((prev) => (prev === p.id ? null : p.id));
                    }
                  }}
                >
                  {(isHover || isSpotlit) && (
                    <rect
                      x={-pillWidth / 2 - 6}
                      y={-FRIEND_HEIGHT / 2 - 6}
                      width={pillWidth + 12}
                      height={FRIEND_HEIGHT + 12}
                      rx={36}
                      fill="none"
                      stroke={p.color}
                      strokeWidth={isSpotlit ? 2.4 : 2.2}
                      strokeDasharray={isHover ? "6 4" : undefined}
                      strokeOpacity={isSpotlit ? 0.65 : 1}
                      pointerEvents="none"
                    />
                  )}
                  <rect
                    className="krum-node-shell"
                    x={-pillWidth / 2}
                    y={-FRIEND_HEIGHT / 2}
                    width={pillWidth}
                    height={FRIEND_HEIGHT}
                    rx={29}
                    fill="#FFFFFF"
                    stroke={p.color}
                    strokeOpacity={isHover || isSpotlit ? 1 : 0.45}
                    strokeWidth={isHover || isSpotlit ? 2.5 : 2}
                    filter="url(#krum-pill-shadow)"
                  />
                  <circle
                    cx={-pillWidth / 2 + 29}
                    cy={0}
                    r={20}
                    fill={p.color}
                    fillOpacity={0.14}
                    pointerEvents="none"
                  />
                  <text
                    x={-pillWidth / 2 + 29}
                    y={6}
                    fontSize="19"
                    textAnchor="middle"
                    pointerEvents="none"
                  >
                    {p.emoji}
                  </text>
                  <text
                    x={-pillWidth / 2 + 57}
                    y={-4}
                    fontSize="13"
                    fontWeight="700"
                    fill="#1A1A1A"
                    pointerEvents="none"
                  >
                    {p.name.length > 10 ? `${p.name.slice(0, 9)}…` : p.name}
                    {isSultan ? " 👑" : ""}
                  </text>
                  <text
                    x={-pillWidth / 2 + 57}
                    y={15}
                    fontSize="12"
                    fontWeight="600"
                    fill="#6D6C67"
                    style={{ fontFamily: "var(--font-mono)" }}
                    pointerEvents="none"
                  >
                    {totalLabel}
                  </text>
                </g>
              );
            })}
          </g>
        </g>
      </svg>

      {/* Bottom-left Quick Assign Dock OR Spotlight / Hint Pill */}
      {selectedItem ? (
        <QuickAssignDock
          bill={bill}
          item={selectedItem}
          assignedIds={selectedAssignedIds}
          onClose={() => onSelectItem(null)}
          onToggleTether={onToggleTether}
          onSplitItemWithAll={onSplitItemWithAll}
          onClearItemTethers={onClearItemTethers}
        />
      ) : activeSpotlightId ? (
        <div className="absolute bottom-3 left-3 z-20 max-w-[min(440px,calc(100%-24px))]">
          <div
            className="krum-card px-3.5 py-2 flex items-center gap-2 text-xs"
            style={{ borderRadius: 9999 }}
          >
            <span>{participantById.get(activeSpotlightId)?.emoji}</span>
            <span className="font-semibold">
              {participantById.get(activeSpotlightId)?.name}
            </span>
            <span style={{ color: "var(--krum-muted)" }}>
              · {t("spotlight_clear")}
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
