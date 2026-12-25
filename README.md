# Krum

> *Split down to the last crumb — patungan santai bareng temen, tanpa drama.*

Krum is a privacy-first, serverless bill-splitting web app built with **React 19 + Vite + TypeScript**. Connect receipt items to friends on a silky 60fps physics tabletop, tap once to split equally, scan Indonesian receipts with your own Gemini API key, and share clean recap cards or local QR links with zero accounts required.

## Highlights

- **Sunlit Ceramic Minimal UI** — Warm stone canvas, matte white floating cards, pastel friend rings, and crisp monospace Rupiah figures (`Plus Jakarta Sans`, `Instrument Serif`, `JetBrains Mono`).
- **60fps Physics Canvas + 1-Tap Assign** — Powered by `d3-force` with direct SVG DOM updates (zero tick-driven React re-renders). Drag items onto friends or tap any item for a quick-assign dock (`Bagi Rata`, `Putus Semua`).
- **Who Paid (`Yang Nalangin`) & Settlement** — Pick who fronted the bill, add bank/e-wallet/QRIS info, and see exact transfer amounts per person.
- **Indonesian-Tuned AI Receipt OCR (BYOK)** — Paste your Google AI Studio Gemini API key (stored locally in your browser) to parse `Paket` combos, `PPN/PB1`, service charges, discounts, and rounding.
- **Multi-Bill Local History & Undo** — Save and switch between multiple hangouts in `localStorage`, plus a 20-step undo stack. Automatically migrates legacy `urunan_session_state` data.
- **Serverless Sharing & Local QR** — Share compact `#share=` URLs (compressed with `lz-string`), client-side generated QR codes (`qrcode`), downloadable JPEG recap cards, and WhatsApp-ready summaries.
- **Bilingual (`ID` / `EN`)** — Defaults to Indonesian with an instant English toggle.

## Development

```bash
npm install
npm run dev       # start Vite dev server
npm test          # run Vitest + React Testing Library
npm run lint      # run ESLint
npm run build     # type-check (tsc -b) and build production bundle
npm run doctor    # run react-doctor health diagnostics
```

## Architecture

- `src/types/bill.ts` — Core TypeScript domain types
- `src/lib/splitMath.ts` — Pure proportional split math, badges, and settlement transfers
- `src/lib/shareCodec.ts` — Compact `lz-string` URL encoding/decoding (backward-compatible with legacy v1 links)
- `src/lib/format.ts` — Currency formatting, emoji inference, and WhatsApp recap formatter
- `src/lib/qr.ts` — Offline client-side QR generator
- `src/lib/gemini.ts` & `src/lib/imagePreprocess.ts` — Receipt OCR service and image preprocessing
- `src/hooks/useKrumStore.ts` — Multi-bill localStorage persistence, read-only guards, and undo stack
- `src/components/PhysicsCanvas.tsx` — Zero-rerender `d3-force` SVG canvas with drag & tap-to-assign
- `src/styles/krum.css` — Tailwind CSS v4 + layered CSS custom properties
