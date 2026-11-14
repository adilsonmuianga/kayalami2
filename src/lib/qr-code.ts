import QRCode from "qrcode";

/**
 * Generates an SVG string representation of a QR code.
 */
export async function generateQrCodeSvg(text: string): Promise<string> {
  try {
    const svg = await QRCode.toString(text, {
      type: "svg",
      margin: 1,
      color: {
        dark: "#075941",
        light: "#ffffff",
      },
      width: 140,
    });
    return svg;
  } catch (error) {
    console.error("Error generating QR code SVG:", error);
    return "";
  }
}

/**
 * Generates a base64 Data URL for embedding directly into <img> tags.
 */
export async function generateQrCodeDataUrl(text: string): Promise<string> {
  try {
    const dataUrl = await QRCode.toDataURL(text, {
      margin: 1,
      color: {
        dark: "#075941",
        light: "#ffffff",
      },
      width: 160,
    });
    return dataUrl;
  } catch (error) {
    console.error("Error generating QR code DataURL:", error);
    return "";
  }
}
