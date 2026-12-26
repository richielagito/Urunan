import { formatRupiah } from "../src/lib/format.js";
import { parsePaymentNote } from "../src/lib/paymentInfo.js";
import { decodeShareCode, extractShareCodeFromPath } from "../src/lib/shareCodec.js";
import { calculateSplit } from "../src/lib/splitMath.js";

const DEFAULT_ORIGIN = "https://trykrum.vercel.app";
const CODE_PATTERN = /^[0-9A-Z]{2,4096}$/i;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getRequestOrigin(request: Request, url: URL): string {
  const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "") || "https";
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;
  if (!host) return DEFAULT_ORIGIN;
  return `${proto}://${host}`;
}

function renderHtmlPage(params: {
  title: string;
  description: string;
  canonicalUrl: string;
  imageUrl: string;
  imageAlt: string;
  redirectUrl: string;
  label: string;
  noscriptLabel: string;
}): Response {
  const {
    title,
    description,
    canonicalUrl,
    imageUrl,
    imageAlt,
    redirectUrl,
    label,
    noscriptLabel,
  } = params;

  const safeRedirectPath = /^\/(?:app#S[0-9A-Z]+)?$/i.test(redirectUrl)
    ? redirectUrl
    : "/";

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="krum" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${escapeHtml(imageUrl)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(imageUrl)}" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(imageUrl)}" />
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: #F5F4F0;
      color: #1A1A1A;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      text-align: center;
      padding: 24px;
    }
    a {
      color: #E85D3F;
      font-weight: 700;
    }
  </style>
</head>
<body>
  <div>
    <p style="font-size:15px;font-weight:700;margin:0 0 6px;">${escapeHtml(label)}</p>
    <noscript><a href="${escapeHtml(safeRedirectPath)}">${escapeHtml(noscriptLabel)}</a></noscript>
  </div>
  <script>window.location.replace("${safeRedirectPath}");</script>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}

export function GET(request: Request): Response {
  const url = new URL(request.url);
  const origin = getRequestOrigin(request, url);
  const rawCode = (
    url.searchParams.get("code") ??
    extractShareCodeFromPath(url.pathname) ??
    ""
  ).trim();

  let cleanCode = rawCode.toUpperCase();
  if (!CODE_PATTERN.test(cleanCode)) {
    return renderHtmlPage({
      title: "krum — Makan Bareng Seru, Split Bill-nya Juga",
      description:
        "Foto struk atau tap siapa pesan apa. Pajak, servis, dan nomor rekening otomatis beres — tinggal kirim ke grup.",
      canonicalUrl: origin,
      imageUrl: `${origin}/og-image.png`,
      imageAlt: "krum — Split bill santai",
      redirectUrl: "/",
      label: "Membuka krum...",
      noscriptLabel: "Buka krum",
    });
  }

  let bill = decodeShareCode(cleanCode);
  if (!bill && cleanCode.startsWith("S") && cleanCode.length > 2) {
    const stripped = cleanCode.slice(1);
    const retry = decodeShareCode(stripped);
    if (retry) {
      cleanCode = stripped;
      bill = retry;
    }
  }

  if (!bill) {
    return renderHtmlPage({
      title: "krum — Makan Bareng Seru, Split Bill-nya Juga",
      description:
        "Foto struk atau tap siapa pesan apa. Pajak, servis, dan nomor rekening otomatis beres — tinggal kirim ke grup.",
      canonicalUrl: origin,
      imageUrl: `${origin}/og-image.png`,
      imageAlt: "krum — Split bill santai",
      redirectUrl: "/",
      label: "Membuka krum...",
      noscriptLabel: "Buka krum",
    });
  }

  const split = calculateSplit(bill);
  const billTitle = bill.billName.trim() || "Rekap Patungan";
  const totalText = formatRupiah(split.totalReceiptCost);
  const title = `${billTitle} · ${totalText}`;

  const topSplits = [...bill.participants]
    .sort((a, b) => (split.individualTotals[b.id] ?? 0) - (split.individualTotals[a.id] ?? 0))
    .slice(0, 3)
    .map((p) => `${p.name} ${formatRupiah(split.individualTotals[p.id] ?? 0)}`)
    .join(", ");
  const extraCount = Math.max(0, bill.participants.length - 3);
  const parsedPayment = parsePaymentNote(bill.paymentNote);
  const transferBank = parsedPayment.providerLabel ?? parsedPayment.customProviderLabel;

  const descParts: string[] = [];
  if (bill.participants.length > 0) {
    descParts.push(`${bill.participants.length} teman`);
  }
  if (topSplits) {
    descParts.push(extraCount > 0 ? `${topSplits} +${extraCount} lainnya` : topSplits);
  }
  if (split.payer && transferBank) {
    descParts.push(`Transfer ke ${split.payer.name} (${transferBank})`);
  } else if (split.payer) {
    descParts.push(`Transfer ke ${split.payer.name}`);
  }
  const rawDesc = descParts.join(" · ") || "Lihat rincian patungan & salin nomor rekening di krum.";
  const description = rawDesc.length > 158 ? `${rawDesc.slice(0, 155).trimEnd()}...` : rawDesc;

  const ogImageUrl = `${origin}/api/og?s=${cleanCode}`;
  const canonicalUrl = `${origin}/s/${cleanCode}`;
  const redirectUrl = `/app#S${cleanCode}`;

  return renderHtmlPage({
    title,
    description,
    canonicalUrl,
    imageUrl: ogImageUrl,
    imageAlt: `Rekap tagihan ${billTitle} total ${totalText} di krum`,
    redirectUrl,
    label: `Membuka rekap ${billTitle}...`,
    noscriptLabel: `Buka rekap ${billTitle} di krum`,
  });
}
