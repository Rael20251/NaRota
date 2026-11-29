import "server-only";
import { emailPublicoAtivo, enviarEmail, urlDoSite } from "./avisar";
import { db } from "./repo";
import { enviarModelo, whatsappAtivo } from "./whatsapp";

/**
 * Avisos para as pessoas (anúncio aprovado, véspera do serviço, destaque acabando...).
 * Saem por e-mail (Resend ou SMTP) e pelo WhatsApp quando o modelo de aviso está aprovado
 * (WHATSAPP_MODELO_AVISO). Cada aviso tem uma chave e sai uma vez só.
 *
 * Modelo do WhatsApp (categoria Utilidade, Português BR):
 *   texto: "Aviso do NaRota: {{1}}"  ·  botão "Visitar site" com URL dinâmica https://SITE/{{1}}
 */
export type Aviso = {
  /** Identifica o aviso para nunca repetir (ex.: "aprovado:<id do perfil>"). */
  chave: string;
  assunto: string;
  /** Uma ou duas frases. Vai no e-mail e na mensagem do WhatsApp. */
  texto: string;
  /** Caminho no site, começando com "/". */
  caminho: string;
};

export type Destino = { email?: string | null; telefone?: string | null };

const modeloAviso = () => process.env.WHATSAPP_MODELO_AVISO;
export const avisosWhatsappAtivos = () => whatsappAtivo() && !!modeloAviso();
export const avisosAtivos = () => !!db() && (emailPublicoAtivo() || avisosWhatsappAtivos());

/** Texto do WhatsApp: uma linha, sem quebras (a Meta recusa quebras de linha em variáveis). */
export const textoWhatsapp = (t: string) => t.replace(/\s+/g, " ").trim().slice(0, 900);

/** Monta o e-mail do aviso. */
export function textoEmail(a: Aviso, base = urlDoSite()) {
  return [a.texto, "", `${base}${a.caminho}`, "", "Para não receber mais avisos, desligue em Minha conta:", `${base}/conta`].join("\n");
}

/** Marca a chave; devolve false se este aviso já tinha saído. */
async function marcar(chave: string) {
  const s = db();
  if (!s) return false;
  const { error } = await s.from("avisos_enviados").insert({ chave });
  return !error;
}

/** Envia um aviso para um destino (e-mail e/ou WhatsApp). Falhas não interrompem quem chamou. */
export async function avisar(destino: Destino, a: Aviso) {
  if (!avisosAtivos() || (!destino.email && !destino.telefone)) return false;
  if (!(await marcar(a.chave))) return false;
  let saiu = false;
  if (destino.email && emailPublicoAtivo()) saiu = (await enviarEmail([destino.email], `NaRota: ${a.assunto}`, textoEmail(a))) || saiu;
  if (destino.telefone && avisosWhatsappAtivos()) {
    try {
      await enviarModelo(
        destino.telefone,
        modeloAviso()!,
        [
          { type: "body", parameters: [{ type: "text", text: textoWhatsapp(a.texto) }] },
          { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: a.caminho.replace(/^\//, "") }] },
        ],
        a.chave,
      );
      saiu = true;
    } catch (e) {
      console.error("[aviso whatsapp]", e);
    }
  }
  return saiu;
}

/** Aviso para uma conta, respeitando a escolha de receber avisos. */
export async function avisarUsuario(usuarioId: string, a: Aviso) {
  const s = db();
  if (!s || !avisosAtivos()) return false;
  const { data } = await s.from("usuarios").select("email, telefone, avisos, ativo").eq("id", usuarioId).maybeSingle();
  if (!data || !data.ativo || !data.avisos) return false;
  return avisar({ email: data.email as string | null, telefone: data.telefone as string | null }, a);
}
