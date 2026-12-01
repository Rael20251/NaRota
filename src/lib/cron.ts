import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Confere o "Authorization: Bearer CRON_SECRET" da Vercel em tempo constante
 * (a resposta não demora mais ou menos conforme quantas letras batem).
 */
export function cronAutorizado(authorization: string | null, segredo = process.env.CRON_SECRET) {
  if (!segredo || !authorization) return false;
  const resumo = (t: string) => createHash("sha256").update(t).digest();
  return timingSafeEqual(resumo(authorization), resumo(`Bearer ${segredo}`));
}
