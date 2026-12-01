import QRCode from "qrcode";

/**
 * Endereço público do site, usado nos QR, e-mails, sitemap e prévias de link.
 * Ordem: NEXT_PUBLIC_SITE_URL (se definida) → domínio de produção da Vercel
 * (vira narota.com.br sozinho quando o domínio for ligado como principal) → endereço atual.
 */
const PRODUCAO_VERCEL = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || (PRODUCAO_VERCEL ? `https://${PRODUCAO_VERCEL}` : "https://narota-theta.vercel.app")
).replace(/\/$/, "");

export function normalizarCodigo(c?: string) {
  const v = (c ?? "").trim().toUpperCase();
  return /^[A-Z0-9_-]{2,32}$/.test(v) ? v : null;
}

export const linkMotorista = (codigo: string) => `${SITE_URL}/?m=${codigo}`;

export function qrSvg(texto: string) {
  return QRCode.toString(texto, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#0E0F12", light: "#FFFFFF" } });
}
