/**
 * De onde a pessoa chegou: etiqueta do link (/?o=instagram) ou o site que mandou a visita (Google, Instagram...).
 * Roda no middleware (sem nada de servidor), por isso fica sem "server-only".
 */
export const ETIQUETA_VALIDA = /^[a-z0-9-]{2,40}$/;

/** Etiqueta escrita à mão no link: minúsculas, sem acento, espaços viram hífen. Inválida → null. */
export function limparEtiqueta(bruta: string | null | undefined): string | null {
  if (!bruta) return null;
  const e = bruta
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[\s_.]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return ETIQUETA_VALIDA.test(e) ? e : null;
}

// Sites conhecidos viram um nome curto; o resto vira "site-dominio".
const CONHECIDOS: [RegExp, string][] = [
  [/(^|\.)google\./, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "facebook"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "whatsapp"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "x-twitter"],
  [/(^|\.)linkedin\.com$/, "linkedin"],
  [/(^|\.)(kwai\.com|kwai-video\.com)$/, "kwai"],
];

/** Origem pelo site que mandou a visita. Mesmo site, endereço inválido ou sem referência → null. */
export function origemDoReferer(referer: string | null | undefined, hostAtual: string | null | undefined): string | null {
  if (!referer) return null;
  let host: string;
  try {
    host = new URL(referer).hostname.toLowerCase();
  } catch {
    return null;
  }
  const atual = (hostAtual ?? "").toLowerCase().split(":")[0];
  if (!host || host === atual || host.endsWith(".vercel.app") || host === "localhost") return null;
  for (const [padrao, nome] of CONHECIDOS) if (padrao.test(host)) return nome;
  return limparEtiqueta(`site-${host.replace(/^www\./, "")}`);
}
