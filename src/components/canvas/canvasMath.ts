import type * as d3 from "d3-force";
import type { BillSession } from "@/types/bill";

export interface SimNode extends d3.SimulationNodeDatum {
  id: string;
  type: "participant" | "item";
  radius: number;
  hw: number;
  hh: number;
}

export interface SimLink extends d3.SimulationLinkDatum<SimNode> {
  id: string;
  itemId: string;
  participantId: string;
  source: string | SimNode;
  target: string | SimNode;
}

export interface LinkElements {
  path: SVGPathElement;
  hit: SVGPathElement;
  beadGroup: SVGGElement;
}

export interface CanvasBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface TopologySpec {
  billId: string;
  participants: Array<{ id: string; nameLen: number }>;
  items: string[];
  links: Array<[string, string]>;
}

export const VIRTUAL_CENTER = 1000;
export const ITEM_WIDTH = 176;
export const ITEM_HEIGHT = 48;
export const FRIEND_MIN_WIDTH = 144;
export const FRIEND_HEIGHT = 58;
export const MIN_ZOOM = 0.35;
export const MAX_ZOOM = 2.5;
export const FIT_MAX_ZOOM = 1.05;
export const INITIAL_ZOOM = 0.9;

export function getParticipantPillWidth(name: string, totalLabel: string): number {
  return Math.max(
    FRIEND_MIN_WIDTH,
    Math.max(name.length, totalLabel.length) * 8 + 68
  );
}

export function getCanvasBounds(nodeCount: number): CanvasBounds {
  const halfX = Math.max(460, 320 + nodeCount * 24);
  const halfY = Math.max(360, 240 + nodeCount * 22);
  return {
    minX: VIRTUAL_CENTER - halfX,
    maxX: VIRTUAL_CENTER + halfX,
    minY: VIRTUAL_CENTER - halfY,
    maxY: VIRTUAL_CENTER + halfY,
  };
}

export function getParticipantOrbit(
  participantCount: number,
  itemCount: number,
  isNarrow: boolean
): { rx: number; ry: number; orbitR: number } {
  const extraP = Math.max(0, participantCount - 5);
  const extraI = Math.max(0, itemCount - 5);
  const rx = (isNarrow ? 225 : 275) + extraP * 28 + (itemCount > 6 ? 70 : 0);
  const ry = (isNarrow ? 190 : 215) + extraP * 22 + extraI * 18;
  return {
    rx,
    ry,
    orbitR: Math.round((rx + ry) / 2),
  };
}

export function getParticipantDefaultPos(
  index: number,
  total: number,
  itemCount: number,
  isNarrow: boolean
): { x: number; y: number } {
  const { rx, ry } = getParticipantOrbit(total, itemCount, isNarrow);
  const angle = -Math.PI * 0.68 + (index / Math.max(1, total)) * Math.PI * 2;
  return {
    x: VIRTUAL_CENTER + Math.cos(angle) * rx,
    y: VIRTUAL_CENTER + Math.sin(angle) * ry,
  };
}

export function getItemDefaultPos(
  index: number,
  total: number
): { x: number; y: number } {
  if (total <= 6) {
    const spread = (index - (total - 1) / 2) * 74;
    return {
      x: VIRTUAL_CENTER + (index % 2 === 0 ? -12 : 12),
      y: VIRTUAL_CENTER + spread,
    };
  }

  const col = index % 2;
  const row = Math.floor(index / 2);
  const rowsInCol = Math.ceil((total - col) / 2);
  return {
    x: VIRTUAL_CENTER + (col === 0 ? -104 : 104),
    y: VIRTUAL_CENTER + (row - (rowsInCol - 1) / 2) * 72,
  };
}

export function clampNode(node: SimNode, bounds: CanvasBounds) {
  if (node.fx != null && node.fy != null) return;
  if (node.x !== undefined && node.y !== undefined) {
    node.x = Math.max(bounds.minX, Math.min(bounds.maxX, node.x));
    node.y = Math.max(bounds.minY, Math.min(bounds.maxY, node.y));
  }
}

export function resolvePillOverlaps(nodes: SimNode[], iterations = 8) {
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

export function buildBezierCurve(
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

export function buildTopologySpecJson(bill: BillSession): string {
  const validPartIds = new Set(bill.participants.map((p) => p.id));
  const validItemIds = new Set(bill.items.map((i) => i.id));
  const links: Array<[string, string]> = [];

  for (const tether of bill.tethers) {
    if (!validItemIds.has(tether.itemId)) continue;
    for (const pid of tether.participantIds) {
      if (!validPartIds.has(pid)) continue;
      links.push([tether.itemId, pid]);
    }
  }

  const spec: TopologySpec = {
    billId: bill.id,
    participants: bill.participants.map((p) => ({
      id: p.id,
      nameLen: p.name.length,
    })),
    items: bill.items.map((i) => i.id),
    links,
  };

  return JSON.stringify(spec);
}
