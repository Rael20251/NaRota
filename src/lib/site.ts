import QRCode from "qrcode";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://narota.com.br").replace(/\/$/, "");

export function normalizarCodigo(c?: string) {
  const v = (c ?? "").trim().toUpperCase();
  return /^[A-Z0-9_-]{2,32}$/.test(v) ? v : null;
}

export const linkMotorista = (codigo: string) => `${SITE_URL}/?m=${codigo}`;

export function qrSvg(texto: string) {
  return QRCode.toString(texto, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#0E0F12", light: "#FFFFFF" } });
}
