import React, { useEffect, useRef, useState, useCallback } from "react";
import * as d3 from "d3-force";
import {
  Plus,
  Minus,
  RotateCcw,
  Trash2,
  X,
  Info,
  Sparkles,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BillSession, SplitCalculation } from "@/types/bill";
import { formatRupiah, inferItemEmoji } from "@/lib/format";
import ShareRecapCard from "@/components/ShareRecapCard";

interface PhysicsCanvasProps {
  bill: BillSession;
  split: SplitCalculation;
  selectedItemId: string | null;
  onSelectItem: (itemId: string | null) => void;
  onToggleTether: (itemId: string, participantId: string) => void;
  onAddTether: (itemId: string, participantId: string) => void;
  onClearItemTethers: (itemId: string) => void;
  onSplitItemWithAll: (itemId: string) => void;
  onClearActiveBill: () => void;
  onOpenShareDialog: () => void;
}

interface SimNode extends d3.SimulationNodeDatum {
  id: string;
  type: "participant" | "item";
  radius: number;
}

interface SimLink extends d3.SimulationLinkDatum<SimNode> {
  id: string;
  itemId: string;
  participantId: string;
  source: string | SimNode;
  target: string | SimNode;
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
  const bow = Math.min(34, dist * 0.14) * (y1 < y2 ? 1 : -1);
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

const VIRTUAL_CENTER = 1000;

export default function PhysicsCanvas({
  bill,
  split,
  selectedItemId,
  onSelectItem,
  onToggleTether,
  onAddTether,
  onClearItemTethers,
  onSplitItemWithAll,
  onClearActiveBill,
  onOpenShareDialog,
}: PhysicsCanvasProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const previewPathRef = useRef<SVGPathElement>(null);

  const nodeElsRef = useRef<Map<string, SVGGElement>>(new Map());
  const linkElsRef = useRef<
    Map<
      string,
      {
        path: SVGPathElement;
        hit: SVGPathElement;
        bead: SVGCircleElement;
      }
    >
  >(new Map());

  const simulationRef = useRef<d3.Simulation<SimNode, SimLink> | null>(null);
  const simNodesRef = useRef<SimNode[]>([]);
  const simLinksRef = useRef<SimLink[]>([]);
  const prevPositionsRef = useRef<
    Map<string, { x: number; y: number; vx: number; vy: number }>
  >(new Map());

  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [zoom, setZoom] = useState(0.95);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const hasCenteredRef = useRef(false);

  const [showHint, setShowHint] = useState(true);
  const [hoveredFriendId, setHoveredFriendId] = useState<string | null>(null);
  const [isAboutToClear, setIsAboutToClear] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  useEffect(() => {
    zoomRef.current = zoom;
    panRef.current = pan;
  }, [zoom, pan]);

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

  // Measure canvas cleanly with ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setDimensions({ width: el.clientWidth, height: el.clientHeight });
      }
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

  const recenterView = useCallback(
    (w = dimensions.width, h = dimensions.height) => {
      const isNarrow = w < 640;
      const nextZoom = isNarrow ? 0.68 : w < 1080 ? 0.82 : 0.88;
      const offsetX = w >= 860 ? -110 : 0;
      setZoom(nextZoom);
      setPan({
        x: w / 2 + offsetX - VIRTUAL_CENTER * nextZoom,
        y: h / 2 - 12 - VIRTUAL_CENTER * nextZoom,
      });
    },
    [dimensions.width, dimensions.height]
  );

  // Initial centering
  useEffect(() => {
    if (!hasCenteredRef.current && dimensions.width > 0 && dimensions.height > 0) {
      hasCenteredRef.current = true;
      recenterView(dimensions.width, dimensions.height);
    }
  }, [dimensions.width, dimensions.height, recenterView]);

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
      refs.path.setAttribute("d", d);
      refs.hit.setAttribute("d", d);
      refs.bead.setAttribute("cx", mx.toFixed(1));
      refs.bead.setAttribute("cy", my.toFixed(1));
    }
  }, []);

  // Build / refresh d3-force simulation when graph topology changes
  useEffect(() => {
    // Save prior node positions for smooth continuity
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

    const isNarrow = dimensions.width < 640;
    const orbitR = isNarrow ? 165 : 235;

    const nextNodes: SimNode[] = [];

    bill.participants.forEach((p, idx) => {
      const angle =
        -Math.PI * 0.72 +
        (idx / Math.max(1, bill.participants.length)) * Math.PI * 2;
      const defaultX = VIRTUAL_CENTER + Math.cos(angle) * orbitR;
      const defaultY = VIRTUAL_CENTER + Math.sin(angle) * (orbitR * 0.85);
      const prev = prevPositionsRef.current.get(p.id);
      nextNodes.push({
        id: p.id,
        type: "participant",
        radius: 92,
        x: prev?.x ?? defaultX,
        y: prev?.y ?? defaultY,
        vx: prev?.vx ?? 0,
        vy: prev?.vy ?? 0,
      });
    });

    bill.items.forEach((item, idx) => {
      const spread = (idx - (bill.items.length - 1) / 2) * 84;
      const prev = prevPositionsRef.current.get(item.id);
      nextNodes.push({
        id: item.id,
        type: "item",
        radius: 86,
        x: prev?.x ?? VIRTUAL_CENTER + (idx % 2 === 0 ? -24 : 24),
        y: prev?.y ?? VIRTUAL_CENTER + spread,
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
      .velocityDecay(0.24)
      .alphaDecay(0.025)
      .force("center", d3.forceCenter(VIRTUAL_CENTER, VIRTUAL_CENTER).strength(0.02))
      .force(
        "collide",
        d3
          .forceCollide<SimNode>()
          .radius((d) => d.radius + 26)
          .strength(0.72)
          .iterations(3)
      )
      .force(
        "charge",
        d3
          .forceManyBody<SimNode>()
          .strength((d) => (d.type === "participant" ? -160 : -90))
          .distanceMax(380)
      )
      .force(
        "link",
        d3
          .forceLink<SimNode, SimLink>(nextLinks)
          .id((d) => d.id)
          .distance(220)
          .strength(0.08)
      )
      .force(
        "radial",
        d3
          .forceRadial<SimNode>(orbitR, VIRTUAL_CENTER, VIRTUAL_CENTER)
          .strength((d) => (d.type === "participant" ? 0.03 : 0.008))
      );

    sim.on("tick", () => {
      for (const n of nextNodes) {
        if (n.x !== undefined && n.y !== undefined) {
          n.x = Math.max(VIRTUAL_CENTER - 420, Math.min(VIRTUAL_CENTER + 420, n.x));
          n.y = Math.max(VIRTUAL_CENTER - 320, Math.min(VIRTUAL_CENTER + 320, n.y));
        }
      }
      paintGraphDom();
    });

    simulationRef.current = sim;
    paintGraphDom();

    return () => {
      sim.on("tick", null);
      sim.stop();
    };
  }, [bill.participants, bill.items, bill.tethers, dimensions.width, paintGraphDom]);

  // Non-passive wheel zoom listener
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const curZoom = zoomRef.current;
      const curPan = panRef.current;
      const factor = e.deltaY < 0 ? 1.07 : 1 / 1.07;
      const nextZoom = Math.max(0.45, Math.min(2.2, curZoom * factor));

      const rect = svg.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const ratio = nextZoom / curZoom;

      setPan({
        x: mx - (mx - curPan.x) * ratio,
        y: my - (my - curPan.y) * ratio,
      });
      setZoom(nextZoom);
    };

    svg.addEventListener("wheel", handleWheel, { passive: false });
    return () => svg.removeEventListener("wheel", handleWheel);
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
    const isNarrow = dimensions.width < 640;
    const orbitR = isNarrow ? 165 : 235;
    bill.participants.forEach((p, idx) => {
      const node = simNodesRef.current.find((n) => n.id === p.id);
      if (!node) return;
      const angle =
        -Math.PI * 0.72 +
        (idx / Math.max(1, bill.participants.length)) * Math.PI * 2;
      node.x = VIRTUAL_CENTER + Math.cos(angle) * orbitR;
      node.y = VIRTUAL_CENTER + Math.sin(angle) * (orbitR * 0.85);
      node.vx = 0;
      node.vy = 0;
    });
    bill.items.forEach((item, idx) => {
      const node = simNodesRef.current.find((n) => n.id === item.id);
      if (!node) return;
      const spread = (idx - (bill.items.length - 1) / 2) * 84;
      node.x = VIRTUAL_CENTER + (idx % 2 === 0 ? -24 : 24);
      node.y = VIRTUAL_CENTER + spread;
      node.vx = 0;
      node.vy = 0;
    });
    simulationRef.current?.alpha(0.6).restart();
    recenterView();
  };

  const zoomStep = (multiplier: number) => {
    const curZoom = zoomRef.current;
    const curPan = panRef.current;
    const nextZoom = Math.max(0.45, Math.min(2.2, curZoom * multiplier));
    const cx = dimensions.width / 2;
    const cy = dimensions.height / 2;
    const ratio = nextZoom / curZoom;
    setPan({
      x: cx - (cx - curPan.x) * ratio,
      y: cy - (cy - curPan.y) * ratio,
    });
    setZoom(nextZoom);
  };

  const startNodeDrag = (
    e: React.PointerEvent<SVGGElement>,
    nodeId: string,
    mode: "move-friend" | "connect-item"
  ) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.stopPropagation();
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
    svgRef.current?.setPointerCapture?.(e.pointerId);
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.target !== svgRef.current) return;
    if (selectedItemId) onSelectItem(null);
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
    svgRef.current?.setPointerCapture?.(e.pointerId);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;

    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;

    if (drag.mode === "pan") {
      setPan({ x: drag.startPanX + dx, y: drag.startPanY + dy });
      return;
    }

    const pt = clientToVirtual(e.clientX, e.clientY);

    if (drag.mode === "move-friend" && drag.nodeId) {
      const node = simNodesRef.current.find((n) => n.id === drag.nodeId);
      if (node) {
        node.fx = pt.x;
        node.fy = pt.y;
        simulationRef.current?.alphaTarget(0.25).restart();
      }
      return;
    }

    if (drag.mode === "connect-item" && drag.nodeId && drag.moved) {
      const src = simNodesRef.current.find((n) => n.id === drag.nodeId);
      if (!src || src.x === undefined || src.y === undefined) return;

      let closestId: string | null = null;
      let closestPt: { x: number; y: number } | null = null;
      let minDist = 115;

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

      // Far-drag clear detection
      const existing = bill.tethers.find((th) => th.itemId === drag.nodeId);
      const hasLinks = Boolean(existing && existing.participantIds.length > 0);
      let farFromAll = true;
      for (const n of simNodesRef.current) {
        if (n.type === "participant" && n.x !== undefined && n.y !== undefined) {
          if (Math.hypot(n.x - pt.x, n.y - pt.y) < 280) {
            farFromAll = false;
            break;
          }
        }
      }
      const nextClear = hasLinks && farFromAll && !closestId;
      if (nextClear !== drag.aboutToClear) {
        drag.aboutToClear = nextClear;
        setIsAboutToClear(nextClear);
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

  const handleSvgPointerUp = () => {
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
    setIsAboutToClear(false);
  };

  const selectedItem = bill.items.find((i) => i.id === selectedItemId) ?? null;
  const selectedTether = selectedItem
    ? bill.tethers.find((th) => th.itemId === selectedItem.id)
    : null;
  const selectedAssignedIds = new Set(selectedTether?.participantIds ?? []);

  return (
    <div
      ref={containerRef}
      className="krum-canvas-pane krum-canvas-bg"
      style={{ border: "1px solid var(--krum-border)" }}
    >
      {/* Top Floating Bar */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div
          className="krum-card px-3.5 py-2 flex items-center gap-2.5 text-xs pointer-events-auto"
          style={{ borderRadius: 9999 }}
        >
          <span className="font-bold truncate max-w-[180px]">
            {bill.billName.trim() || t("new_bill_default")}
          </span>
          <span style={{ color: "var(--krum-border-strong)" }}>•</span>
          <span
            className="px-2 py-0.5 rounded-full font-semibold whitespace-nowrap"
            style={{
              background: split.isSplitComplete
                ? "var(--krum-success-bg)"
                : "var(--krum-warn-bg)",
              color: split.isSplitComplete
                ? "var(--krum-success-fg)"
                : "var(--krum-warn-fg)",
            }}
          >
            {split.isSplitComplete
              ? `✓ ${t("split_status_complete")}`
              : t("split_status_partial", { count: split.unassignedItemCount })}
          </span>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={handleArrange}
            className="krum-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            <span>{t("arrange_btn")}</span>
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
            <span>{confirmClear ? t("reset_confirm_short") : t("clear_bill")}</span>
          </button>
        </div>
      </div>

      {/* Zoom Controls */}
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
          className="krum-mono text-xs font-semibold py-0.5 select-none"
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
                const participant = bill.participants.find((p) => p.id === pid);
                const itemExists = bill.items.some((i) => i.id === tether.itemId);
                if (!participant || !itemExists) return null;
                const linkId = `${tether.itemId}::${pid}`;
                const isClearing =
                  isAboutToClear && dragRef.current.nodeId === tether.itemId;

                return (
                  <g key={linkId}>
                    <path
                      ref={(el) => {
                        if (!el) return;
                        const entry = linkElsRef.current.get(linkId) ?? {
                          path: el,
                          hit: el,
                          bead: document.createElementNS(
                            "http://www.w3.org/2000/svg",
                            "circle"
                          ),
                        };
                        entry.hit = el;
                        linkElsRef.current.set(linkId, entry);
                      }}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={20}
                      className="cursor-pointer"
                      onDoubleClick={() => onToggleTether(tether.itemId, pid)}
                    />
                    <path
                      ref={(el) => {
                        if (!el) return;
                        const entry = linkElsRef.current.get(linkId) ?? {
                          path: el,
                          hit: el,
                          bead: document.createElementNS(
                            "http://www.w3.org/2000/svg",
                            "circle"
                          ),
                        };
                        entry.path = el;
                        linkElsRef.current.set(linkId, entry);
                      }}
                      fill="none"
                      stroke={isClearing ? "#B42318" : participant.color}
                      strokeWidth={1.9}
                      strokeLinecap="round"
                      strokeOpacity={isClearing ? 0.5 : 0.55}
                      pointerEvents="none"
                    />
                    <circle
                      ref={(el) => {
                        if (!el) return;
                        const entry = linkElsRef.current.get(linkId) ?? {
                          path: document.createElementNS(
                            "http://www.w3.org/2000/svg",
                            "path"
                          ),
                          hit: document.createElementNS(
                            "http://www.w3.org/2000/svg",
                            "path"
                          ),
                          bead: el,
                        };
                        entry.bead = el;
                        linkElsRef.current.set(linkId, entry);
                      }}
                      r={4.5}
                      fill={isClearing ? "#B42318" : participant.color}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      pointerEvents="none"
                    />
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
              const tether = bill.tethers.find((th) => th.itemId === item.id);
              const assignedSet = new Set(tether?.participantIds ?? []);
              const assigned = tether
                ? bill.participants.filter((p) => assignedSet.has(p.id))
                : [];
              const shortName =
                item.name.length > 16 ? `${item.name.slice(0, 15)}…` : item.name;
              const priceLabel = formatRupiah(item.price * item.quantity);
              const width = 180;
              const height = 48;

              return (
                <g
                  key={item.id}
                  ref={(el) => {
                    if (el) nodeElsRef.current.set(item.id, el);
                    else nodeElsRef.current.delete(item.id);
                  }}
                  className="krum-node-item"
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
                    x={-width / 2}
                    y={-height / 2}
                    width={width}
                    height={height}
                    rx={18}
                    fill="#FFFFFF"
                    stroke={isSelected ? "#E85D3F" : "#E7E5DF"}
                    strokeWidth={isSelected ? 2.4 : 1.2}
                    filter="url(#krum-pill-shadow)"
                  />
                  <text
                    x={-width / 2 + 18}
                    y={5}
                    fontSize="16"
                    textAnchor="middle"
                    pointerEvents="none"
                  >
                    {inferItemEmoji(item.name)}
                  </text>
                  <text
                    x={-width / 2 + 34}
                    y={-3}
                    fontSize="12"
                    fontWeight="700"
                    fill="#1A1A1A"
                    pointerEvents="none"
                  >
                    {shortName}
                  </text>
                  <text
                    x={-width / 2 + 34}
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
                      cx={width / 2 - 14 - idx * 9}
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
              const isSultan = split.badges[p.id]?.key === "sultan";
              const pillWidth = Math.max(
                148,
                Math.max(p.name.length, totalLabel.length) * 8 + 70
              );
              const pillHeight = 60;

              return (
                <g
                  key={p.id}
                  ref={(el) => {
                    if (el) nodeElsRef.current.set(p.id, el);
                    else nodeElsRef.current.delete(p.id);
                  }}
                  className="krum-node-friend"
                  aria-label={`${p.name} ${totalLabel}`}
                  onPointerDown={(e) => startNodeDrag(e, p.id, "move-friend")}
                >
                  {isHover && (
                    <rect
                      x={-pillWidth / 2 - 6}
                      y={-pillHeight / 2 - 6}
                      width={pillWidth + 12}
                      height={pillHeight + 12}
                      rx={36}
                      fill="none"
                      stroke={p.color}
                      strokeWidth={2.2}
                      strokeDasharray="6 4"
                      pointerEvents="none"
                    />
                  )}
                  <rect
                    x={-pillWidth / 2}
                    y={-pillHeight / 2}
                    width={pillWidth}
                    height={pillHeight}
                    rx={30}
                    fill="#FFFFFF"
                    stroke={p.color}
                    strokeOpacity={isHover ? 1 : 0.45}
                    strokeWidth={isHover ? 2.6 : 2}
                    filter="url(#krum-pill-shadow)"
                  />
                  <circle
                    cx={-pillWidth / 2 + 30}
                    cy={0}
                    r={21}
                    fill={p.color}
                    fillOpacity={0.14}
                    pointerEvents="none"
                  />
                  <text
                    x={-pillWidth / 2 + 30}
                    y={6}
                    fontSize="20"
                    textAnchor="middle"
                    pointerEvents="none"
                  >
                    {p.emoji}
                  </text>
                  <text
                    x={-pillWidth / 2 + 60}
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
                    x={-pillWidth / 2 + 60}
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

      {/* Bottom-left Quick Assign Dock OR Hint Pill */}
      {selectedItem ? (
        <div className="absolute bottom-3 left-3 z-30 max-w-[min(520px,calc(100%-24px))]">
          <div className="krum-card-float p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-base">{inferItemEmoji(selectedItem.name)}</span>
                <span className="font-bold text-sm truncate">
                  {selectedItem.name}
                </span>
                <span
                  className="krum-mono text-xs font-semibold shrink-0"
                  style={{ color: "var(--krum-muted)" }}
                >
                  {selectedItem.quantity}× ·{" "}
                  {formatRupiah(selectedItem.price * selectedItem.quantity)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSelectItem(null)}
                className="krum-btn-secondary w-7 h-7 inline-flex items-center justify-center shrink-0"
                aria-label={t("close_dock_aria")}
              >
                <X className="size-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {bill.participants.map((p) => {
                const active = selectedAssignedIds.has(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleTether(selectedItem.id, p.id)}
                    className="krum-assign-chip"
                    style={{ "--chip-color": p.color } as React.CSSProperties}
                  >
                    <span>{p.emoji}</span>
                    <span>{p.name}</span>
                    {active && <span style={{ color: p.color }}>✓</span>}
                  </button>
                );
              })}
            </div>

            <div
              className="flex items-center gap-2 pt-2"
              style={{ borderTop: "1px solid var(--krum-border)" }}
            >
              <button
                type="button"
                onClick={() => onSplitItemWithAll(selectedItem.id)}
                className="krum-btn-primary px-3 py-1.5 text-xs"
              >
                {t("split_all")}
              </button>
              <button
                type="button"
                onClick={() => onClearItemTethers(selectedItem.id)}
                className="krum-btn-secondary px-3 py-1.5 text-xs"
              >
                {t("clear_links_btn")}
              </button>
            </div>
          </div>
        </div>
      ) : (
        (showHint || isAboutToClear) && (
          <div className="absolute bottom-3 left-3 z-20 max-w-[min(440px,calc(100%-24px))]">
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
                {isAboutToClear
                  ? t("canvas_release_clear")
                  : t("canvas_hint")}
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

      {/* Desktop Floating Sunlit Mini Recap Card */}
      {bill.participants.length > 0 && (
        <div className="krum-mini-recap absolute bottom-3 right-3 z-20 w-[280px]">
          <ShareRecapCard
            bill={bill}
            split={split}
            compact
            actionSlot={
              <button
                type="button"
                onClick={onOpenShareDialog}
                className="krum-btn-primary w-full py-2 text-xs"
              >
                {t("settle_btn")}
              </button>
            }
          />
        </div>
      )}
    </div>
  );
}
