import "server-only";
import { normalizarTelefone } from "./repo";

/**
 * Canais de atendimento, definidos na Vercel (nada fica fixo no código):
 * SUPORTE_WHATSAPP (ex.: 61999990000), SUPORTE_EMAIL e SUPORTE_HORARIO.
 * Sem eles, a página de ajuda mostra só as respostas e o formulário de denúncia.
 */
export function canaisSuporte() {
  const zap = process.env.SUPORTE_WHATSAPP ? normalizarTelefone(process.env.SUPORTE_WHATSAPP) : null;
  const email = process.env.SUPORTE_EMAIL?.trim();
  return {
    whatsapp: zap,
    email: email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null,
    horario: process.env.SUPORTE_HORARIO?.trim() || null,
  };
}
