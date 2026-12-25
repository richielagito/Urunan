import QRCode from "qrcode";

export async function generateQrDataUrl(text: string): Promise<string> {
  const svg = await QRCode.toString(text, {
    type: "svg",
    margin: 2,
    errorCorrectionLevel: "L",
    color: {
      dark: "#1A1A1A",
      light: "#FFFFFF",
    },
  });
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
