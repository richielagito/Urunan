import type * as d3 from "d3-force";
import type { BillSession } from "@/types/bill";

export interface SimNode extends d3.SimulationNodeDatum {
  id: string;
  type: "participant" | "item";
  radius: number;
  hw: number;
  hh: number;
  anchorX?: number;
  anchorY?: number;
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
export const ITEM_WIDTH = 156;
export const ITEM_HEIGHT = 44;
export const FRIEND_MIN_WIDTH = 128;
export const FRIEND_HEIGHT = 46;
export const MIN_ZOOM = 0.35;
export const MAX_ZOOM = 2.5;
export const FIT_MAX_ZOOM = 1.08;
export const INITIAL_ZOOM = 0.92;

export function getParticipantPillWidth(name: string, totalLabel: string): number {
  return Math.max(
    FRIEND_MIN_WIDTH,
    Math.max(Math.min(name.length, 10) + 2, totalLabel.length) * 7.2 + 54
  );
}

export function getCanvasBounds(nodeCount: number): CanvasBounds {
  const halfX = Math.max(480, 340 + nodeCount * 22);
  const halfY = Math.max(380, 260 + nodeCount * 24);
  return {
    minX: VIRTUAL_CENTER - halfX,
    maxX: VIRTUAL_CENTER + halfX,
    minY: VIRTUAL_CENTER - halfY,
    maxY: VIRTUAL_CENTER + halfY,
  };
}

export function getBipartiteChannelHalf(
  _participantCount: number,
  _itemCount: number,
  isNarrow: boolean
): number {
  void _participantCount;
  void _itemCount;
  return isNarrow ? 118 : 162;
}

/**
 * Sorts items using the barycenter heuristic so items sit vertically close
 * to their connected friends, dramatically cutting crossing silk ribbons.
 * Unassigned items float cleanly to the top when any links exist.
 */
export function getBarycenterItemOrder(
  itemIds: string[],
  participantIds: string[],
  links: Array<[string, string]>
): string[] {
  if (itemIds.length <= 1 || links.length === 0) return [...itemIds];

  const pIndexById = new Map<string, number>();
  participantIds.forEach((pid, idx) => pIndexById.set(pid, idx));

  const sums = new Map<string, number>();
  const counts = new Map<string, number>();
  for (const [itemId, pid] of links) {
    const pIdx = pIndexById.get(pid);
    if (pIdx === undefined) continue;
    sums.set(itemId, (sums.get(itemId) ?? 0) + pIdx);
    counts.set(itemId, (counts.get(itemId) ?? 0) + 1);
  }

  return itemIds
    .map((id, origIdx) => {
      const count = counts.get(id) ?? 0;
      const score = count > 0 ? (sums.get(id) ?? 0) / count : -1;
      return { id, score, origIdx };
    })
    .sort((a, b) => a.score - b.score || a.origIdx - b.origIdx)
    .map((entry) => entry.id);
}

/**
 * Places friends in a clean left-hand vertical column with a subtle ceramic bow
 * so the ribbon channel stays airy and readable.
 */
export function getParticipantDefaultPos(
  index: number,
  total: number,
  itemCount: number,
  isNarrow: boolean
): { x: number; y: number } {
  const channelHalf = getBipartiteChannelHalf(total, itemCount, isNarrow);
  const bow = total >= 4 ? Math.sin((index / (total - 1)) * Math.PI) * 14 : 0;
  const stepY = total > 8 ? 54 : 60;
  return {
    x: VIRTUAL_CENTER - channelHalf - bow,
    y: VIRTUAL_CENTER + (index - (total - 1) / 2) * stepY,
  };
}

/**
 * Places food items in a single clean column on the right for <= 11 items
 * (zero lines crossing behind any food token!), and 2 tidy columns for 12+.
 */
export function getItemDefaultPos(
  index: number,
  total: number,
  isNarrow = false
): { x: number; y: number } {
  const channelHalf = getBipartiteChannelHalf(0, total, isNarrow);
  if (total <= 11) {
    const stepY = total > 8 ? 54 : 58;
    return {
      x: VIRTUAL_CENTER + channelHalf + 16,
      y: VIRTUAL_CENTER + (index - (total - 1) / 2) * stepY,
    };
  }

  const col = index % 2;
  const row = Math.floor(index / 2);
  const rowsInCol = Math.ceil((total - col) / 2);
  return {
    x: VIRTUAL_CENTER + channelHalf + (col === 0 ? 12 : 184),
    y: VIRTUAL_CENTER + (row - (rowsInCol - 1) / 2) * 56,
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
  const padX = 12;
  const padY = 8;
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

/**
 * Computes a horizontal-tangent S-curve cubic Bezier connecting the facing edges
 * of a friend pill and a food token so ribbons never cut across node text.
 */
export function buildSilkCurve(
  partNode: { x: number; y: number; hw: number },
  itemNode: { x: number; y: number; hw: number }
): {
  d: string;
  mx: number;
  my: number;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
} {
  const itemRightOfFriend = itemNode.x >= partNode.x;
  const sx = itemRightOfFriend ? partNode.x + partNode.hw : partNode.x - partNode.hw;
  const ex = itemRightOfFriend ? itemNode.x - itemNode.hw : itemNode.x + itemNode.hw;
  const sy = partNode.y;
  const ey = itemNode.y;

  const spanX = Math.abs(ex - sx);
  const pull = Math.max(38, Math.min(spanX * 0.48, 155));
  const dir = ex >= sx ? 1 : -1;
  const c1x = sx + dir * pull;
  const c2x = ex - dir * pull;

  const mx = 0.125 * sx + 0.375 * c1x + 0.375 * c2x + 0.125 * ex;
  const my = 0.5 * (sy + ey);

  return {
    d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${sy.toFixed(1)}, ${c2x.toFixed(1)} ${ey.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    mx,
    my,
    sx,
    sy,
    ex,
    ey,
  };
}

/**
 * Graceful S-curve Bezier used for drag-preview connections.
 */
export function buildBezierCurve(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { d: string; mx: number; my: number } {
  const spanX = Math.abs(x2 - x1);
  const pull = Math.max(38, Math.min(spanX * 0.48, 155));
  const dir = x2 >= x1 ? 1 : -1;
  const c1x = x1 + dir * pull;
  const c2x = x2 - dir * pull;
  const mx = 0.125 * x1 + 0.375 * c1x + 0.375 * c2x + 0.125 * x2;
  const my = 0.5 * (y1 + y2);
  return {
    d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${c1x.toFixed(1)} ${y1.toFixed(1)}, ${c2x.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    mx,
    my,
  };
}

/**
 * Generates clean multi-owner segmented ceramic ring SVG arc paths for a food disc.
 * Only intended for `colors.length >= 2` (use a `<circle>` for 1 owner).
 */
export function buildRingSegments(
  colors: string[],
  cx: number,
  cy: number,
  radius: number
): Array<{ color: string; d: string }> {
  if (colors.length < 2) return [];
  const count = colors.length;
  const stepDeg = 360 / count;
  const gapDeg = count > 8 ? Math.max(3, 56 / count) : 7;
  const sweepDeg = Math.max(4, stepDeg - gapDeg);
  const largeArc = sweepDeg > 180 ? 1 : 0;

  return colors.map((color, i) => {
    const startDeg = -90 + i * stepDeg + gapDeg / 2;
    const endDeg = startDeg + sweepDeg;
    const startRad = (startDeg * Math.PI) / 180;
    const endRad = (endDeg * Math.PI) / 180;
    const x1 = cx + radius * Math.cos(startRad);
    const y1 = cy + radius * Math.sin(startRad);
    const x2 = cx + radius * Math.cos(endRad);
    const y2 = cy + radius * Math.sin(endRad);
    return {
      color,
      d: `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    };
  });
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
