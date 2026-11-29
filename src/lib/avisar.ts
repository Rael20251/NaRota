import "server-only";
import { SITE_URL } from "./site";

// Enquanto o domínio não está no ar, o link aponta para o endereço da Vercel.
const endereco = () =>
  process.env.NEXT_PUBLIC_SITE_URL ? SITE_URL : process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : SITE_URL;

/**
 * Manda um e-mail para a equipe quando entra algo para revisar.
 * Usa o Resend (resend.com) se RESEND_API_KEY e AVISO_EMAIL estiverem configurados;
 * sem eles, não faz nada. Falhas nunca atrapalham quem está publicando.
 */
export async function avisarEquipe(assunto: string, linhas: string[]) {
  const chave = process.env.RESEND_API_KEY;
  const para = process.env.AVISO_EMAIL;
  if (!chave || !para) return;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.AVISO_REMETENTE ?? "NaRota <onboarding@resend.dev>",
        to: para.split(",").map((x) => x.trim()),
        subject: `NaRota: ${assunto}`,
        text: [...linhas, "", `Revisar: ${endereco()}/admin`].join("\n"),
      }),
    });
    if (!r.ok) console.error("[avisar]", r.status, await r.text());
  } catch (e) {
    console.error("[avisar]", e);
  }
}
