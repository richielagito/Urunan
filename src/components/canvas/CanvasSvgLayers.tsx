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
  ITEM_WIDTH,
  buildRingSegments,
  getParticipantPillWidth,
  type LinkElements,
} from "@/components/canvas/canvasMath";

interface CanvasTethersLayerProps {
  tethers: Tether[];
  participantById: Map<string, Participant>;
  itemIdsSet: Set<string>;
  clearingItemId: string | null;
  activeSpotlightId: string | null;
  selectedItemId: string | null;
  totalLinks: number;
  participantCount: number;
  itemAssignedCountMap: Map<string, number>;
  hoveredNodeId: string | null;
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
  selectedItemId,
  totalLinks,
  participantCount,
  itemAssignedCountMap,
  hoveredNodeId,
  clearLinksLabel,
  registerLinkEl,
  onToggleTether,
}: CanvasTethersLayerProps) {
  const hasFocus = Boolean(activeSpotlightId || selectedItemId || hoveredNodeId);
  const isDenseGraph = totalLinks > 12;

  return (
    <g className="krum-links-layer">
      {tethers.flatMap((tether) =>
        tether.participantIds.map((pid) => {
          const participant = participantById.get(pid);
          if (!participant || !itemIdsSet.has(tether.itemId)) return null;
          const linkId = `${tether.itemId}::${pid}`;
          const isClearing = clearingItemId === tether.itemId;
          const isFocused =
            activeSpotlightId === pid ||
            selectedItemId === tether.itemId ||
            (!activeSpotlightId &&
              !selectedItemId &&
              (hoveredNodeId === pid || hoveredNodeId === tether.itemId));
          const isSharedAll =
            participantCount >= 4 &&
            (itemAssignedCountMap.get(tether.itemId) ?? 0) >= participantCount;
          const showBead = Boolean(
            (activeSpotlightId === pid || selectedItemId === tether.itemId) &&
              !isClearing
          );

          let strokeColor = participant.color;
          let strokeWidth = 1.75;
          let strokeOpacity = 0.5;
          let strokeDasharray: string | undefined;

          if (isClearing) {
            strokeColor = "#B42318";
            strokeWidth = 2.0;
            strokeOpacity = 0.55;
          } else if (isFocused) {
            strokeWidth = 2.5;
            strokeOpacity = 0.9;
          } else if (hasFocus) {
            strokeWidth = 1.1;
            strokeOpacity = 0.06;
          } else if (isDenseGraph && isSharedAll) {
            strokeWidth = 1.0;
            strokeOpacity = 0.14;
            strokeDasharray = "3 4";
          } else if (isDenseGraph) {
            strokeWidth = 1.25;
            strokeOpacity = 0.26;
          }

          return (
            <g key={linkId}>
              <path
                ref={(el) => registerLinkEl(linkId, "hit", el)}
                fill="none"
                stroke="transparent"
                strokeWidth={18}
                className="cursor-pointer"
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onToggleTether(tether.itemId, pid);
                }}
              />
              <path
                ref={(el) => registerLinkEl(linkId, "path", el)}
                fill="none"
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeOpacity={strokeOpacity}
                strokeDasharray={strokeDasharray}
                pointerEvents="none"
                style={{ transition: "stroke-opacity 160ms ease, stroke-width 160ms ease" }}
              />
              <g
                ref={(el) => registerLinkEl(linkId, "beadGroup", el)}
                className="krum-link-bead"
                aria-hidden={!showBead}
                style={{
                  opacity: showBead ? 1 : 0,
                  pointerEvents: showBead ? "auto" : "none",
                  transition: "opacity 150ms ease",
                }}
              >
                <circle
                  r={7.5}
                  fill={participant.color}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  pointerEvents="none"
                />
                <path
                  d="M -2.4 -2.4 L 2.4 2.4 M 2.4 -2.4 L -2.4 2.4"
                  stroke="#FFFFFF"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  pointerEvents="none"
                />
                <circle
                  r={13}
                  fill="transparent"
                  className="cursor-pointer krum-bead-hit"
                  role={showBead ? "button" : undefined}
                  tabIndex={showBead ? 0 : -1}
                  aria-label={
                    showBead ? `${participant.name} — ${clearLinksLabel}` : undefined
                  }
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
  onHoverNode: (nodeId: string | null) => void;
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
  onHoverNode,
  onClearItemTethers,
  onSelectItem,
}: CanvasItemsLayerProps) {
  const discCx = -ITEM_WIDTH / 2 + 20;
  const discR = 20;
  const ringR = 19.5;
  const labelX = -ITEM_WIDTH / 2 + 48;

  return (
    <g className="krum-items-layer">
      {items.map((item) => {
        const isSelected = selectedItemId === item.id;
        const tether = tetherByItemId.get(item.id);
        const assignedSet = new Set(tether?.participantIds ?? []);
        const assigned = participants.filter((p) => assignedSet.has(p.id));
        const isUnassigned = assigned.length === 0;
        const isAllAssigned =
          participants.length >= 2 && assigned.length === participants.length;
        const isDimmed = activeSpotlightId
          ? !assignedSet.has(activeSpotlightId)
          : Boolean(selectedItemId && !isSelected);
        const shortName =
          item.name.length > 14 ? `${item.name.slice(0, 13)}…` : item.name;
        const priceLabel = formatRupiah(item.price * item.quantity);
        const segments =
          assigned.length >= 2
            ? buildRingSegments(
                assigned.map((p) => p.color),
                discCx,
                0,
                ringR
              )
            : [];

        return (
          <g
            key={item.id}
            ref={(el) => registerNodeEl(item.id, el)}
            className="krum-node-item"
            style={{
              opacity: isDimmed ? (activeSpotlightId ? 0.24 : 0.42) : 1,
              transition: "opacity 160ms ease",
            }}
            role="button"
            tabIndex={0}
            aria-label={`${item.name} ${priceLabel}`}
            onPointerDown={(e) => onStartNodeDrag(e, item.id, "connect-item")}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") onHoverNode(item.id);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") onHoverNode(null);
            }}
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
            {/* Invisible unified hit region covering both disc & label */}
            <rect
              x={-ITEM_WIDTH / 2 - 2}
              y={-22}
              width={ITEM_WIDTH + 4}
              height={44}
              rx={22}
              fill="transparent"
            />

            {/* Soft flat vector shadow under ceramic food disc */}
            <circle
              cx={discCx}
              cy={2.5}
              r={discR}
              fill="#1A1A1A"
              fillOpacity={0.075}
              pointerEvents="none"
            />

            {/* Selection halo ring */}
            {isSelected && (
              <circle
                cx={discCx}
                cy={0}
                r={24.5}
                fill="none"
                stroke="#E85D3F"
                strokeWidth={2}
                strokeOpacity={0.75}
                pointerEvents="none"
              />
            )}

            {/* Ceramic porcelain disc */}
            <circle
              className="krum-node-shell"
              cx={discCx}
              cy={0}
              r={discR}
              fill={isUnassigned ? "#FFFDF8" : "#FFFFFF"}
              stroke="none"
              pointerEvents="none"
            />

            {/* Ownership Ring: dashed amber (0), solid color (1), segmented ceramic arcs (2+) */}
            {isUnassigned ? (
              <circle
                cx={discCx}
                cy={0}
                r={ringR}
                fill="none"
                stroke="#D97706"
                strokeWidth={1.8}
                strokeDasharray="4 3"
                pointerEvents="none"
              />
            ) : assigned.length === 1 ? (
              <circle
                cx={discCx}
                cy={0}
                r={ringR}
                fill="none"
                stroke={assigned[0].color}
                strokeWidth={2.8}
                pointerEvents="none"
              />
            ) : (
              <g pointerEvents="none">
                {segments.map((seg, idx) => (
                  <path
                    key={`${item.id}-seg-${idx}`}
                    d={seg.d}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={3.0}
                    strokeLinecap="round"
                  />
                ))}
              </g>
            )}

            {/* Food emoji */}
            <text
              x={discCx}
              y={6}
              fontSize="18"
              textAnchor="middle"
              pointerEvents="none"
            >
              {inferItemEmoji(item.name)}
            </text>

            {/* Quantity micro-pill when qty > 1 */}
            {item.quantity > 1 && (
              <g pointerEvents="none" transform={`translate(${discCx - 14}, -15)`}>
                <rect
                  x={-10}
                  y={-7}
                  width={20}
                  height={14}
                  rx={7}
                  fill="#1A1A1A"
                  stroke="#FFFFFF"
                  strokeWidth={1.4}
                />
                <text
                  x={0}
                  y={3.5}
                  fontSize="8.5"
                  fontWeight="700"
                  fill="#FFFFFF"
                  textAnchor="middle"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  ×{item.quantity}
                </text>
              </g>
            )}

            {/* Subtle frameless canvas halo keeping text razor sharp without bulky card chrome */}
            <rect
              x={labelX - 5}
              y={-18}
              width={ITEM_WIDTH - 43}
              height={36}
              rx={10}
              fill={isSelected ? "#FDECE7" : "#F5F4F0"}
              fillOpacity={isSelected ? 0.94 : 0.8}
              stroke={isSelected ? "#E85D3F" : "none"}
              strokeWidth={isSelected ? 1.2 : 0}
              strokeOpacity={0.45}
              pointerEvents="none"
            />

            <text
              x={labelX}
              y={-3}
              fontSize="12"
              fontWeight="700"
              fill="#1A1A1A"
              pointerEvents="none"
            >
              {shortName}
            </text>
            <text
              x={labelX}
              y={12}
              fontSize="10.5"
              fontWeight="600"
              fill="#6D6C67"
              style={{ fontFamily: "var(--font-mono)" }}
              pointerEvents="none"
            >
              {priceLabel}
              <tspan
                fill={
                  isUnassigned
                    ? "#B45309"
                    : isAllAssigned
                      ? "#1F6E4E"
                      : "#6D6C67"
                }
                fontWeight="700"
              >
                {isUnassigned ? " · ?" : ` · ÷${assigned.length}`}
              </tspan>
            </text>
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
  selectedItemId: string | null;
  selectedAssignedIds: Set<string>;
  registerNodeEl: (nodeId: string, el: SVGGElement | null) => void;
  onStartNodeDrag: (
    e: React.PointerEvent<SVGGElement>,
    nodeId: string,
    mode: "move-friend" | "connect-item"
  ) => void;
  onHoverNode: (nodeId: string | null) => void;
  onToggleSpotlight: (participantId: string) => void;
}

export const CanvasFriendsLayer = React.memo(function CanvasFriendsLayer({
  participants,
  individualTotals,
  badges,
  hoveredFriendId,
  activeSpotlightId,
  selectedItemId,
  selectedAssignedIds,
  registerNodeEl,
  onStartNodeDrag,
  onHoverNode,
  onToggleSpotlight,
}: CanvasFriendsLayerProps) {
  return (
    <g className="krum-friends-layer">
      {participants.map((p) => {
        const totalLabel = formatRupiah(individualTotals[p.id] ?? 0);
        const isHover = hoveredFriendId === p.id;
        const isSpotlit = activeSpotlightId === p.id;
        const isItemLinked = Boolean(selectedItemId && selectedAssignedIds.has(p.id));
        const isDimmed = activeSpotlightId
          ? !isSpotlit
          : Boolean(selectedItemId && !isItemLinked);
        const isSultan = badges[p.id]?.key === "sultan";
        const pillWidth = getParticipantPillWidth(p.name, totalLabel);

        return (
          <g
            key={p.id}
            ref={(el) => registerNodeEl(p.id, el)}
            className="krum-node-friend"
            style={{
              opacity: isDimmed ? (activeSpotlightId ? 0.26 : 0.58) : 1,
              transition: "opacity 160ms ease",
            }}
            role="button"
            tabIndex={0}
            aria-pressed={isSpotlit}
            aria-label={`${p.name} ${totalLabel}`}
            onPointerDown={(e) => onStartNodeDrag(e, p.id, "move-friend")}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") onHoverNode(p.id);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") onHoverNode(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onToggleSpotlight(p.id);
              }
            }}
          >
            {(isHover || isSpotlit || isItemLinked) && (
              <rect
                x={-pillWidth / 2 - 5}
                y={-FRIEND_HEIGHT / 2 - 5}
                width={pillWidth + 10}
                height={FRIEND_HEIGHT + 10}
                rx={28}
                fill="none"
                stroke={p.color}
                strokeWidth={isSpotlit ? 2.3 : 2}
                strokeDasharray={isHover ? "5 4" : undefined}
                strokeOpacity={isSpotlit ? 0.72 : 0.55}
                pointerEvents="none"
              />
            )}

            {/* Soft flat vector shadow */}
            <rect
              x={-pillWidth / 2}
              y={-FRIEND_HEIGHT / 2 + 2.5}
              width={pillWidth}
              height={FRIEND_HEIGHT}
              rx={23}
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
              rx={23}
              fill="#FFFFFF"
              stroke={p.color}
              strokeOpacity={isHover || isSpotlit || isItemLinked ? 1 : 0.52}
              strokeWidth={isHover || isSpotlit || isItemLinked ? 2.2 : 1.7}
            />

            <circle
              cx={-pillWidth / 2 + 23}
              cy={0}
              r={15.5}
              fill={p.color}
              fillOpacity={0.14}
              pointerEvents="none"
            />
            <text
              x={-pillWidth / 2 + 23}
              y={5.5}
              fontSize="16"
              textAnchor="middle"
              pointerEvents="none"
            >
              {p.emoji}
            </text>

            <text
              x={-pillWidth / 2 + 45}
              y={-3}
              fontSize="12.5"
              fontWeight="700"
              fill="#1A1A1A"
              pointerEvents="none"
            >
              {p.name.length > 9 ? `${p.name.slice(0, 8)}…` : p.name}
              {isSultan ? " 👑" : ""}
            </text>
            <text
              x={-pillWidth / 2 + 45}
              y={12}
              fontSize="11"
              fontWeight="600"
              fill="#6D6C67"
              style={{ fontFamily: "var(--font-mono)" }}
              pointerEvents="none"
            >
              {totalLabel}
            </text>

            {/* Right-edge connection port dot */}
            <circle
              cx={pillWidth / 2}
              cy={0}
              r={3.5}
              fill={p.color}
              stroke="#FFFFFF"
              strokeWidth={1.5}
              pointerEvents="none"
            />
          </g>
        );
      })}
    </g>
  );
});
