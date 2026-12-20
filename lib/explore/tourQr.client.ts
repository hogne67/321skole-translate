// Generate locally. The sharing key must never go to a third-party QR service.
export async function tourQrData(url: string, format: "download" | "poster" = "download"): Promise<string> {
  const { default: qr } = await import("qrcode");
  // A ~4 cm code on A4 needs about 470 px at 300 dpi. Limit memory when rendering all stops.
  return qr.toDataURL(url, { errorCorrectionLevel: "M", margin: 4, scale: format === "poster" ? 12 : 24 });
}
