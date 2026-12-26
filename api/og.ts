import { ImageResponse } from "@vercel/og";
import { formatRupiah } from "../src/lib/format.js";
import { parsePaymentNote } from "../src/lib/paymentInfo.js";
import { decodeShareCode } from "../src/lib/shareCodec.js";
import { calculateSplit } from "../src/lib/splitMath.js";

type StyleRecord = Record<string, string | number | undefined>;
type ChildNode = OgNode | string | null | false | undefined;

interface OgNode {
  type: string;
  props: {
    style?: StyleRecord;
    children?: ChildNode | ChildNode[];
    [key: string]: unknown;
  };
}

interface DensityProfile {
  rowGap: number;
  padV: number;
  padH: number;
  innerGap: number;
  avatarSize: number;
  avatarFont: number;
  nameFont: number;
  amountFont: number;
  badgeFont: number;
  barHeight: number;
  cardRadius: number;
}

function el(
  type: string,
  style: StyleRecord,
  children?: ChildNode | ChildNode[]
): OgNode {
  return {
    type,
    props: {
      style,
      children,
    },
  };
}

function svgEl(type: string, props: Record<string, unknown>): OgNode {
  return { type, props };
}

function buildBrandMark(size = 46): OgNode {
  return svgEl("svg", {
    width: size,
    height: size,
    viewBox: "0 0 32 32",
    children: [
      svgEl("rect", { x: 2, y: 2, width: 28, height: 28, rx: 10, fill: "#E85D3F" }),
      svgEl("circle", { cx: 13.5, cy: 17, r: 6.5, fill: "#FFFFFF" }),
      svgEl("circle", { cx: 22, cy: 11, r: 2.5, fill: "#FFFFFF" }),
      svgEl("circle", { cx: 22.5, cy: 19, r: 1.7, fill: "#FFD9CF" }),
    ],
  });
}

function truncateText(text: string, maxLen: number): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(1, maxLen - 1)).trimEnd()}…`;
}

function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

function getDensityProfile(totalParticipants: number): DensityProfile {
  if (totalParticipants <= 3) {
    return {
      rowGap: 14,
      padV: 16,
      padH: 20,
      innerGap: 8,
      avatarSize: 44,
      avatarFont: 21,
      nameFont: 28,
      amountFont: 28,
      badgeFont: 15,
      barHeight: 9,
      cardRadius: 20,
    };
  }
  if (totalParticipants === 4) {
    return {
      rowGap: 12,
      padV: 13,
      padH: 18,
      innerGap: 7,
      avatarSize: 40,
      avatarFont: 19,
      nameFont: 26,
      amountFont: 26,
      badgeFont: 14,
      barHeight: 8,
      cardRadius: 18,
    };
  }
  if (totalParticipants === 5) {
    return {
      rowGap: 9,
      padV: 10,
      padH: 16,
      innerGap: 6,
      avatarSize: 36,
      avatarFont: 17,
      nameFont: 24,
      amountFont: 24,
      badgeFont: 13,
      barHeight: 7,
      cardRadius: 16,
    };
  }
  return {
    rowGap: 10,
    padV: 11,
    padH: 18,
    innerGap: 6,
    avatarSize: 38,
    avatarFont: 18,
    nameFont: 25,
    amountFont: 25,
    badgeFont: 14,
    barHeight: 7,
    cardRadius: 17,
  };
}

function getTitleFontSize(titleLen: number): number {
  if (titleLen <= 18) return 44;
  if (titleLen <= 26) return 38;
  return 34;
}

function getTotalFontSize(totalLen: number): number {
  if (totalLen <= 10) return 68;
  if (totalLen <= 12) return 60;
  return 50;
}

function getMaxNameLength(amountLen: number, isPayer: boolean): number {
  if (amountLen >= 11) {
    return isPayer ? 10 : 13;
  }
  return isPayer ? 12 : 16;
}

function buildFallbackCard(): OgNode {
  return el(
    "div",
    {
      width: 1200,
      height: 630,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "#F5F4F0",
      fontFamily: "sans-serif",
    },
    el(
      "div",
      {
        width: 1148,
        height: 578,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFFFFF",
        border: "2px solid #E7E5DF",
        borderRadius: "32px",
        gap: "22px",
      },
      [
        el(
          "div",
          {
            display: "flex",
            alignItems: "center",
            gap: "16px",
          },
          [
            buildBrandMark(60),
            el(
              "span",
              {
                fontSize: "52px",
                fontWeight: 800,
                color: "#1A1A1A",
                letterSpacing: "-0.04em",
              },
              "krum"
            ),
          ]
        ),
        el(
          "div",
          {
            fontSize: "42px",
            fontWeight: 800,
            color: "#1A1A1A",
            textAlign: "center",
            marginLeft: "48px",
            marginRight: "48px",
            letterSpacing: "-0.02em",
          },
          "Makan bareng seru, split bill-nya juga."
        ),
        el(
          "div",
          {
            fontSize: "24px",
            fontWeight: 600,
            color: "#5C5B56",
            textAlign: "center",
            marginLeft: "48px",
            marginRight: "48px",
          },
          "Gratis · Tanpa akun · Langsung di browser"
        ),
      ]
    )
  );
}

function buildBillCard(code: string): OgNode {
  let bill = decodeShareCode(code);
  if (!bill && code.startsWith("S") && code.length > 2) {
    bill = decodeShareCode(code.slice(1));
  }
  if (!bill) {
    return buildFallbackCard();
  }

  const split = calculateSplit(bill);
  const billTitle = truncateText(bill.billName || "Rekap Patungan", 32);
  const totalFormatted = formatRupiah(split.totalReceiptCost);
  const countPill = `${bill.participants.length} teman · ${bill.items.length} menu`;

  const parsedPayment = parsePaymentNote(bill.paymentNote);
  const bankLabel = parsedPayment.providerLabel ?? parsedPayment.customProviderLabel;
  const paymentDetail =
    parsedPayment.hasAccountNumber && parsedPayment.accountDisplay
      ? `${bankLabel ? `${bankLabel} · ` : ""}${truncateText(parsedPayment.accountDisplay, 22)}`
      : truncateText(bill.paymentNote.trim(), 28);

  const sortedParticipants = [...bill.participants].sort(
    (a, b) => (split.individualTotals[b.id] ?? 0) - (split.individualTotals[a.id] ?? 0)
  );
  const maxAmount = Math.max(
    1,
    ...sortedParticipants.map((p) => split.individualTotals[p.id] ?? 0)
  );

  const density = getDensityProfile(sortedParticipants.length);
  const showOverflowRow = sortedParticipants.length > 5;
  const visibleParticipants = showOverflowRow
    ? sortedParticipants.slice(0, 4)
    : sortedParticipants.slice(0, 5);
  const remainingParticipants = showOverflowRow ? sortedParticipants.slice(4) : [];
  const remainingCount = remainingParticipants.length;

  const rightRows: ChildNode[] = visibleParticipants.map((p) => {
    const amount = split.individualTotals[p.id] ?? 0;
    const amountText = formatRupiah(amount);
    const pct = Math.max(6, Math.min(100, Math.round((amount / maxAmount) * 100)));
    const isPayer = split.payer?.id === p.id;
    const maxNameLen = getMaxNameLength(amountText.length, isPayer);

    return el(
      "div",
      {
        display: "flex",
        flexDirection: "column",
        gap: `${density.innerGap}px`,
        padding: `${density.padV}px ${density.padH}px`,
        borderRadius: `${density.cardRadius}px`,
        backgroundColor: "#FAF9F6",
        border: "1.5px solid #ECEAE3",
      },
      [
        el(
          "div",
          {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          },
          [
            el(
              "div",
              {
                display: "flex",
                alignItems: "center",
                gap: "12px",
              },
              [
                el(
                  "div",
                  {
                    width: `${density.avatarSize}px`,
                    height: `${density.avatarSize}px`,
                    borderRadius: `${Math.round(density.avatarSize / 2)}px`,
                    backgroundColor: p.color || "#E85D3F",
                    color: "#FFFFFF",
                    fontSize: `${density.avatarFont}px`,
                    fontWeight: 800,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  },
                  getInitial(p.name)
                ),
                el(
                  "span",
                  {
                    fontSize: `${density.nameFont}px`,
                    fontWeight: 700,
                    color: "#1A1A1A",
                    whiteSpace: "nowrap",
                  },
                  truncateText(p.name, maxNameLen)
                ),
                isPayer
                  ? el(
                      "span",
                      {
                        fontSize: `${density.badgeFont}px`,
                        fontWeight: 800,
                        color: "#1F6E4E",
                        backgroundColor: "#E9F6F0",
                        padding: "3px 10px",
                        borderRadius: "999px",
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                      },
                      "Nalangin"
                    )
                  : null,
              ]
            ),
            el(
              "span",
              {
                fontSize: `${density.amountFont}px`,
                fontWeight: 800,
                color: "#1A1A1A",
                whiteSpace: "nowrap",
                flexShrink: 0,
              },
              amountText
            ),
          ]
        ),
        el(
          "div",
          {
            display: "flex",
            width: "100%",
            height: `${density.barHeight}px`,
            borderRadius: "999px",
            backgroundColor: "#ECEAE3",
            overflow: "hidden",
          },
          el("div", {
            width: `${pct}%`,
            height: `${density.barHeight}px`,
            borderRadius: "999px",
            backgroundColor: p.color || "#E85D3F",
          })
        ),
      ]
    );
  });

  if (showOverflowRow && remainingCount > 0) {
    const miniAvatars = remainingParticipants.slice(0, 3).map((p, idx) =>
      el(
        "div",
        {
          width: "28px",
          height: "28px",
          borderRadius: "14px",
          backgroundColor: p.color || "#6D6C67",
          color: "#FFFFFF",
          fontSize: "13px",
          fontWeight: 800,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: "2px solid #F1EFEA",
          marginLeft: idx === 0 ? "0px" : "-8px",
          flexShrink: 0,
        },
        getInitial(p.name)
      )
    );

    rightRows.push(
      el(
        "div",
        {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "12px",
          padding: "12px 18px",
          borderRadius: "16px",
          backgroundColor: "#F1EFEA",
        },
        [
          el(
            "div",
            {
              display: "flex",
              alignItems: "center",
              flexShrink: 0,
            },
            miniAvatars
          ),
          el(
            "span",
            {
              color: "#1A1A1A",
              fontSize: "21px",
              fontWeight: 700,
              whiteSpace: "nowrap",
            },
            `+${remainingCount} teman lainnya · Tap untuk rincian`
          ),
        ]
      )
    );
  }

  if (rightRows.length === 0) {
    rightRows.push(
      el(
        "div",
        {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100%",
          padding: "24px",
          borderRadius: "20px",
          backgroundColor: "#F1EFEA",
          color: "#5C5B56",
          fontSize: "24px",
          fontWeight: 700,
        },
        "Belum ada peserta di tagihan ini"
      )
    );
  }

  return el(
    "div",
    {
      width: 1200,
      height: 630,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "#F5F4F0",
      fontFamily: "sans-serif",
    },
    el(
      "div",
      {
        width: 1148,
        height: 578,
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#FFFFFF",
        border: "2px solid #E7E5DF",
        borderRadius: "32px",
      },
      [
        // Header bar (exact 1076px wide, 90px tall incl. marginTop)
        el(
          "div",
          {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: "24px",
            marginLeft: "36px",
            marginRight: "36px",
            paddingBottom: "18px",
            borderBottom: "2px solid #F1EFEA",
          },
          [
            el(
              "div",
              {
                display: "flex",
                alignItems: "center",
                gap: "12px",
              },
              [
                buildBrandMark(46),
                el(
                  "span",
                  {
                    fontSize: "36px",
                    fontWeight: 800,
                    color: "#1A1A1A",
                    letterSpacing: "-0.03em",
                  },
                  "krum"
                ),
              ]
            ),
            el(
              "div",
              {
                display: "flex",
                alignItems: "center",
                padding: "8px 20px",
                borderRadius: "999px",
                backgroundColor: "#F1EFEA",
                color: "#44433E",
                fontSize: "22px",
                fontWeight: 700,
                whiteSpace: "nowrap",
              },
              countPill
            ),
          ]
        ),

        // Main 2-column content (exact 1076 x 438)
        el(
          "div",
          {
            display: "flex",
            flexDirection: "row",
            marginTop: "24px",
            marginLeft: "36px",
            marginRight: "36px",
            marginBottom: "26px",
            height: 438,
          },
          [
            // Left summary column (472px + 28px marginRight = 500px)
            el(
              "div",
              {
                width: 472,
                height: 438,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                marginRight: "28px",
              },
              [
                el(
                  "div",
                  {
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  },
                  [
                    el(
                      "span",
                      {
                        fontSize: "19px",
                        fontWeight: 800,
                        color: "#E85D3F",
                        letterSpacing: "0.13em",
                      },
                      "TOTAL TAGIHAN"
                    ),
                    el(
                      "div",
                      {
                        fontSize: `${getTitleFontSize(billTitle.length)}px`,
                        fontWeight: 800,
                        color: "#1A1A1A",
                        lineHeight: 1.13,
                        letterSpacing: "-0.02em",
                      },
                      billTitle
                    ),
                    el(
                      "div",
                      {
                        fontSize: `${getTotalFontSize(totalFormatted.length)}px`,
                        fontWeight: 800,
                        color: "#1A1A1A",
                        marginTop: "8px",
                        letterSpacing: "-0.035em",
                        whiteSpace: "nowrap",
                      },
                      totalFormatted
                    ),
                  ]
                ),

                split.payer
                  ? el(
                      "div",
                      {
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                        padding: "18px 22px",
                        borderRadius: "22px",
                        backgroundColor: "#F1EFEA",
                      },
                      [
                        el(
                          "span",
                          {
                            fontSize: "18px",
                            fontWeight: 700,
                            color: "#5C5B56",
                          },
                          `Transfer ke ${truncateText(split.payer.name, 20)}`
                        ),
                        paymentDetail
                          ? el(
                              "span",
                              {
                                fontSize: "24px",
                                fontWeight: 800,
                                color: "#1A1A1A",
                                whiteSpace: "nowrap",
                              },
                              paymentDetail
                            )
                          : null,
                      ]
                    )
                  : el(
                      "div",
                      {
                        display: "flex",
                        padding: "16px 20px",
                        borderRadius: "18px",
                        backgroundColor: "#FDECE7",
                        color: "#BE3E22",
                        fontSize: "20px",
                        fontWeight: 700,
                      },
                      "Tap link untuk lihat rincian"
                    ),
              ]
            ),

            // Dashed vertical divider (2px)
            el("div", {
              width: 2,
              height: 438,
              borderLeft: "2px dashed #E2DFD7",
            }),

            // Right participant breakdown (28px marginLeft + 546px = 574px)
            el(
              "div",
              {
                width: 546,
                height: 438,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                marginLeft: "28px",
                gap: `${density.rowGap}px`,
              },
              rightRows
            ),
          ]
        ),
      ]
    )
  );
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const code = (url.searchParams.get("s") ?? "").trim().toUpperCase();
  const tree = code ? buildBillCard(code) : buildFallbackCard();

  return new ImageResponse(tree as never, {
    width: 1200,
    height: 630,
    headers: {
      "Cache-Control": "public, immutable, no-transform, max-age=31536000",
    },
  });
}
