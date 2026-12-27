import React from "react";
import type {
  GamifiedBadge,
  Participant,
  ReceiptItem,
  Tether,
} from "@/types/bill";
import { formatRupiah, inferItemEmoji } from "@/lib/format";
import {
  FRIEND_HEIGHT,
  ITEM_HEIGHT,
  ITEM_WIDTH,
  getParticipantPillWidth,
  type LinkElements,
} from "@/components/canvas/canvasMath";

interface CanvasTethersLayerProps {
  tethers: Tether[];
  participantById: Map<string, Participant>;
  itemIdsSet: Set<string>;
  clearingItemId: string | null;
  activeSpotlightId: string | null;
  clearLinksLabel: string;
  registerLinkEl: <K extends keyof LinkElements>(
    linkId: string,
    key: K,
    el: LinkElements[K] | null
  ) => void;
  onToggleTether: (itemId: string, participantId: string) => void;
}

export const CanvasTethersLayer = React.memo(function CanvasTethersLayer({
  tethers,
  participantById,
  itemIdsSet,
  clearingItemId,
  activeSpotlightId,
  clearLinksLabel,
  registerLinkEl,
  onToggleTether,
}: CanvasTethersLayerProps) {
  return (
    <g className="krum-links-layer">
      {tethers.flatMap((tether) =>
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
              <g ref={(el) => registerLinkEl(linkId, "beadGroup", el)}>
                <circle
                  r={isSpotlit ? 5.5 : 4.5}
                  fill={isClearing ? "#B42318" : participant.color}
                  fillOpacity={isDimmed ? 0.2 : 1}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  pointerEvents="none"
                />
                {/* Clickable midpoint bead hit target for 1-tap unlink */}
                <circle
                  r={12}
                  fill="transparent"
                  className="cursor-pointer krum-bead-hit"
                  role="button"
                  tabIndex={0}
                  aria-label={`${participant.name} — ${clearLinksLabel}`}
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
            </g>
          );
        })
      )}
    </g>
  );
});

interface CanvasItemsLayerProps {
  items: ReceiptItem[];
  participants: Participant[];
  tetherByItemId: Map<string, Tether>;
  selectedItemId: string | null;
  activeSpotlightId: string | null;
  registerNodeEl: (nodeId: string, el: SVGGElement | null) => void;
  onStartNodeDrag: (
    e: React.PointerEvent<SVGGElement>,
    nodeId: string,
    mode: "move-friend" | "connect-item"
  ) => void;
  onClearItemTethers: (itemId: string) => void;
  onSelectItem: (itemId: string | null) => void;
}

export const CanvasItemsLayer = React.memo(function CanvasItemsLayer({
  items,
  participants,
  tetherByItemId,
  selectedItemId,
  activeSpotlightId,
  registerNodeEl,
  onStartNodeDrag,
  onClearItemTethers,
  onSelectItem,
}: CanvasItemsLayerProps) {
  return (
    <g className="krum-items-layer">
      {items.map((item) => {
        const isSelected = selectedItemId === item.id;
        const tether = tetherByItemId.get(item.id);
        const assignedSet = new Set(tether?.participantIds ?? []);
        const assigned = participants.filter((p) => assignedSet.has(p.id));
        const isDimmed = Boolean(
          activeSpotlightId && !assignedSet.has(activeSpotlightId)
        );
        const shortName =
          item.name.length > 15 ? `${item.name.slice(0, 14)}…` : item.name;
        const priceLabel = formatRupiah(item.price * item.quantity);

        return (
          <g
            key={item.id}
            ref={(el) => registerNodeEl(item.id, el)}
            className="krum-node-item"
            style={{
              opacity: isDimmed ? 0.22 : 1,
              transition: "opacity 160ms ease",
            }}
            role="button"
            tabIndex={0}
            aria-label={`${item.name} ${priceLabel}`}
            onPointerDown={(e) => onStartNodeDrag(e, item.id, "connect-item")}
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
              x={-ITEM_WIDTH / 2}
              y={-ITEM_HEIGHT / 2 + 5}
              width={ITEM_WIDTH}
              height={ITEM_HEIGHT}
              rx={18}
              fill="#1A1A1A"
              fillOpacity={0.03}
              pointerEvents="none"
            />
            <rect
              x={-ITEM_WIDTH / 2}
              y={-ITEM_HEIGHT / 2 + 2}
              width={ITEM_WIDTH}
              height={ITEM_HEIGHT}
              rx={18}
              fill="#1A1A1A"
              fillOpacity={0.055}
              pointerEvents="none"
            />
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
  );
});

interface CanvasFriendsLayerProps {
  participants: Participant[];
  individualTotals: Record<string, number>;
  badges: Record<string, GamifiedBadge | null>;
  hoveredFriendId: string | null;
  activeSpotlightId: string | null;
  registerNodeEl: (nodeId: string, el: SVGGElement | null) => void;
  onStartNodeDrag: (
    e: React.PointerEvent<SVGGElement>,
    nodeId: string,
    mode: "move-friend" | "connect-item"
  ) => void;
  onToggleSpotlight: (participantId: string) => void;
}

export const CanvasFriendsLayer = React.memo(function CanvasFriendsLayer({
  participants,
  individualTotals,
  badges,
  hoveredFriendId,
  activeSpotlightId,
  registerNodeEl,
  onStartNodeDrag,
  onToggleSpotlight,
}: CanvasFriendsLayerProps) {
  return (
    <g className="krum-friends-layer">
      {participants.map((p) => {
        const totalLabel = formatRupiah(individualTotals[p.id] ?? 0);
        const isHover = hoveredFriendId === p.id;
        const isSpotlit = activeSpotlightId === p.id;
        const isDimmed = Boolean(activeSpotlightId && !isSpotlit);
        const isSultan = badges[p.id]?.key === "sultan";
        const pillWidth = getParticipantPillWidth(p.name, totalLabel);

        return (
          <g
            key={p.id}
            ref={(el) => registerNodeEl(p.id, el)}
            className="krum-node-friend"
            style={{
              opacity: isDimmed ? 0.28 : 1,
              transition: "opacity 160ms ease",
            }}
            role="button"
            tabIndex={0}
            aria-pressed={isSpotlit}
            aria-label={`${p.name} ${totalLabel}`}
            onPointerDown={(e) => onStartNodeDrag(e, p.id, "move-friend")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onToggleSpotlight(p.id);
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
              x={-pillWidth / 2}
              y={-FRIEND_HEIGHT / 2 + 5}
              width={pillWidth}
              height={FRIEND_HEIGHT}
              rx={29}
              fill="#1A1A1A"
              fillOpacity={0.03}
              pointerEvents="none"
            />
            <rect
              x={-pillWidth / 2}
              y={-FRIEND_HEIGHT / 2 + 2}
              width={pillWidth}
              height={FRIEND_HEIGHT}
              rx={29}
              fill="#1A1A1A"
              fillOpacity={0.055}
              pointerEvents="none"
            />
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
  );
});
