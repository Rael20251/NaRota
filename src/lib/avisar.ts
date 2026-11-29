import "server-only";
import { SITE_URL } from "./site";

// Enquanto o domínio não está no ar, o link aponta para o endereço da Vercel.
export const urlDoSite = () =>
  process.env.NEXT_PUBLIC_SITE_URL ? SITE_URL : process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : SITE_URL;

/**
 * Manda um e-mail para a equipe quando entra algo para revisar.
 * Usa o Resend (resend.com) se RESEND_API_KEY e AVISO_EMAIL estiverem configurados;
 * sem eles, não faz nada. Falhas nunca atrapalham quem está publicando.
 */
export async function avisarEquipe(assunto: string, linhas: string[]) {
  const para = process.env.AVISO_EMAIL;
  if (!para) return;
  await enviarEmail(para.split(",").map((x) => x.trim()), `NaRota: ${assunto}`, [...linhas, "", `Revisar: ${urlDoSite()}/admin`].join("\n"));
}

/** E-mail para o público (alertas) só quando há remetente próprio: o remetente de teste do Resend só entrega para o dono da conta. */
export const emailPublicoAtivo = () => !!(process.env.RESEND_API_KEY && process.env.AVISO_REMETENTE);

/** Envia um e-mail de texto pelo Resend. Devolve true se foi aceito. */
export async function enviarEmail(para: string[], assunto: string, texto: string) {
  const chave = process.env.RESEND_API_KEY;
  if (!chave || !para.length) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.AVISO_REMETENTE ?? "NaRota <onboarding@resend.dev>", to: para, subject: assunto, text: texto }),
    });
    if (!r.ok) console.error("[email]", r.status, await r.text());
    return r.ok;
  } catch (e) {
    console.error("[email]", e);
    return false;
  }
}
