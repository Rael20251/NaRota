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

/** SMTP próprio (ex.: Gmail com senha de app), usado enquanto não há domínio verificado no Resend. */
const smtpAtivo = () => !!(process.env.SMTP_HOST && process.env.SMTP_USUARIO && process.env.SMTP_SENHA);

/**
 * E-mail para o público (alertas e avisos): pelo Resend com remetente próprio, ou pelo SMTP.
 * O remetente de teste do Resend só entrega para o dono da conta.
 */
export const emailPublicoAtivo = () => !!(process.env.RESEND_API_KEY && process.env.AVISO_REMETENTE) || smtpAtivo();

async function enviarPorSmtp(para: string[], assunto: string, texto: string) {
  try {
    const { createTransport } = await import("nodemailer");
    const porta = Number(process.env.SMTP_PORTA || 465);
    const t = createTransport({
      host: process.env.SMTP_HOST,
      port: porta,
      secure: porta === 465,
      auth: { user: process.env.SMTP_USUARIO, pass: process.env.SMTP_SENHA },
    });
    // Um e-mail por pessoa: ninguém vê o endereço dos outros.
    for (const p of para) await t.sendMail({ from: process.env.SMTP_REMETENTE || `NaRota <${process.env.SMTP_USUARIO}>`, to: p, subject: assunto, text: texto });
    return true;
  } catch (e) {
    console.error("[smtp]", e);
    return false;
  }
}

/** Envia um e-mail de texto pelo Resend (ou pelo SMTP, se configurado e sem remetente no Resend). Devolve true se foi aceito. */
export async function enviarEmail(para: string[], assunto: string, texto: string) {
  if (!para.length) return false;
  const chave = process.env.RESEND_API_KEY;
  if (smtpAtivo() && !(chave && process.env.AVISO_REMETENTE)) return enviarPorSmtp(para, assunto, texto);
  if (!chave) return false;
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
