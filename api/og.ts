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

function buildBrandMark(size = 44): OgNode {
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
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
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
        width: 1120,
        height: 550,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFFFFF",
        border: "2px solid #E7E5DF",
        borderRadius: "32px",
        padding: "48px",
        gap: "20px",
      },
      [
        el(
          "div",
          {
            display: "flex",
            alignItems: "center",
            gap: "14px",
          },
          [
            buildBrandMark(54),
            el(
              "span",
              {
                fontSize: "48px",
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
            fontSize: "34px",
            fontWeight: 700,
            color: "#1A1A1A",
            textAlign: "center",
          },
          "Makan bareng seru, split bill-nya juga."
        ),
        el(
          "div",
          {
            fontSize: "20px",
            color: "#6D6C67",
            textAlign: "center",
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
  const billTitle = truncateText(bill.billName || "Rekap Patungan", 34);
  const totalFormatted = formatRupiah(split.totalReceiptCost);
  const countPill = `${bill.participants.length} teman · ${bill.items.length} menu`;

  const parsedPayment = parsePaymentNote(bill.paymentNote);
  const bankLabel = parsedPayment.providerLabel ?? parsedPayment.customProviderLabel;
  const paymentDetail = parsedPayment.hasAccountNumber && parsedPayment.accountDisplay
    ? [
        bankLabel,
        parsedPayment.accountDisplay,
        parsedPayment.accountHolder ? `a.n. ${truncateText(parsedPayment.accountHolder, 20)}` : "",
      ]
        .filter(Boolean)
        .join(" · ")
    : truncateText(bill.paymentNote.trim(), 34);

  const sortedParticipants = [...bill.participants].sort(
    (a, b) => (split.individualTotals[b.id] ?? 0) - (split.individualTotals[a.id] ?? 0)
  );
  const maxAmount = Math.max(
    1,
    ...sortedParticipants.map((p) => split.individualTotals[p.id] ?? 0)
  );
  const showOverflowRow = sortedParticipants.length > 5;
  const visibleParticipants = showOverflowRow
    ? sortedParticipants.slice(0, 4)
    : sortedParticipants.slice(0, 5);
  const remainingCount = sortedParticipants.length - visibleParticipants.length;

  const rightRows: ChildNode[] = visibleParticipants.map((p) => {
    const amount = split.individualTotals[p.id] ?? 0;
    const pct = Math.max(6, Math.min(100, Math.round((amount / maxAmount) * 100)));
    const isPayer = split.payer?.id === p.id;

    return el(
      "div",
      {
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        padding: "12px 16px",
        borderRadius: "18px",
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
                    width: "36px",
                    height: "36px",
                    borderRadius: "18px",
                    backgroundColor: p.color || "#E85D3F",
                    color: "#FFFFFF",
                    fontSize: "17px",
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  },
                  getInitial(p.name)
                ),
                el(
                  "span",
                  {
                    fontSize: "22px",
                    fontWeight: 700,
                    color: "#1A1A1A",
                  },
                  truncateText(p.name, 16)
                ),
                isPayer
                  ? el(
                      "span",
                      {
                        fontSize: "13px",
                        fontWeight: 700,
                        color: "#1F6E4E",
                        backgroundColor: "#E9F6F0",
                        padding: "3px 10px",
                        borderRadius: "999px",
                      },
                      "Nalangin"
                    )
                  : null,
              ]
            ),
            el(
              "span",
              {
                fontSize: "22px",
                fontWeight: 800,
                color: "#1A1A1A",
              },
              formatRupiah(amount)
            ),
          ]
        ),
        el(
          "div",
          {
            display: "flex",
            width: "100%",
            height: "7px",
            borderRadius: "999px",
            backgroundColor: "#ECEAE3",
            overflow: "hidden",
          },
          el("div", {
            width: `${pct}%`,
            height: "7px",
            borderRadius: "999px",
            backgroundColor: p.color || "#E85D3F",
          })
        ),
      ]
    );
  });

  if (showOverflowRow && remainingCount > 0) {
    rightRows.push(
      el(
        "div",
        {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "12px 16px",
          borderRadius: "16px",
          backgroundColor: "#F1EFEA",
          color: "#54534E",
          fontSize: "17px",
          fontWeight: 700,
        },
        `+${remainingCount} teman lainnya · Tap untuk rincian`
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
          color: "#6D6C67",
          fontSize: "20px",
          fontWeight: 600,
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
        width: 1120,
        height: 550,
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#FFFFFF",
        border: "2px solid #E7E5DF",
        borderRadius: "32px",
      },
      [
        // Header bar
        el(
          "div",
          {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: "32px",
            marginLeft: "40px",
            marginRight: "40px",
            paddingBottom: "22px",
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
                buildBrandMark(40),
                el(
                  "span",
                  {
                    fontSize: "30px",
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
                padding: "8px 18px",
                borderRadius: "999px",
                backgroundColor: "#F1EFEA",
                color: "#54534E",
                fontSize: "17px",
                fontWeight: 700,
              },
              countPill
            ),
          ]
        ),

        // Main 2-column content
        el(
          "div",
          {
            display: "flex",
            flexDirection: "row",
            marginTop: "28px",
            marginLeft: "40px",
            marginRight: "40px",
            marginBottom: "36px",
            height: 390,
          },
          [
            // Left summary column
            el(
              "div",
              {
                width: 420,
                height: 390,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                marginRight: "32px",
              },
              [
                el(
                  "div",
                  {
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  },
                  [
                    el(
                      "span",
                      {
                        fontSize: "15px",
                        fontWeight: 700,
                        color: "#E85D3F",
                        letterSpacing: "0.14em",
                      },
                      "TOTAL TAGIHAN"
                    ),
                    el(
                      "div",
                      {
                        fontSize: "34px",
                        fontWeight: 800,
                        color: "#1A1A1A",
                        lineHeight: 1.15,
                      },
                      billTitle
                    ),
                    el(
                      "div",
                      {
                        fontSize: "52px",
                        fontWeight: 800,
                        color: "#1A1A1A",
                        marginTop: "6px",
                        letterSpacing: "-0.03em",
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
                        padding: "16px 20px",
                        borderRadius: "20px",
                        backgroundColor: "#F1EFEA",
                      },
                      [
                        el(
                          "span",
                          {
                            fontSize: "14px",
                            fontWeight: 700,
                            color: "#6D6C67",
                          },
                          `Transfer ke ${truncateText(split.payer.name, 20)}`
                        ),
                        paymentDetail
                          ? el(
                              "span",
                              {
                                fontSize: "19px",
                                fontWeight: 700,
                                color: "#1A1A1A",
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
                        padding: "12px 18px",
                        borderRadius: "16px",
                        backgroundColor: "#FDECE7",
                        color: "#BE3E22",
                        fontSize: "16px",
                        fontWeight: 700,
                      },
                      "Tap link untuk lihat rincian"
                    ),
              ]
            ),

            // Dashed divider
            el("div", {
              width: 2,
              height: 390,
              borderLeft: "2px dashed #E7E5DF",
            }),

            // Right participant breakdown
            el(
              "div",
              {
                width: 550,
                height: 390,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                marginLeft: "32px",
                gap: "12px",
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
