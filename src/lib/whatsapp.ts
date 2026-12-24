import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { urlDoSite } from "./avisar";
import { nomeCategoria } from "./catalogo";
import { db } from "./repo";

/**
 * Mensagens automáticas pela API oficial do WhatsApp (Cloud API da Meta).
 * Sem WHATSAPP_TOKEN e WHATSAPP_PHONE_NUMBER_ID, nada é enviado e o site segue como antes.
 *
 * Mensagens que a empresa inicia precisam de modelos aprovados pela Meta:
 * - WHATSAPP_MODELO_CODIGO (padrão "narota_codigo"): categoria Autenticação, botão "copiar código".
 * - WHATSAPP_MODELO_FECHOU (padrão "narota_fechou"): categoria Utilidade, 1 variável no texto
 *   e 1 botão de link para `${site}/f/{{1}}`.
 */
export const whatsappAtivo = () => !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && db());

const VERSAO = () => process.env.WHATSAPP_API_VERSAO || "v23.0";
const modeloCodigo = () => process.env.WHATSAPP_MODELO_CODIGO || "narota_codigo";
const modeloFechou = () => process.env.WHATSAPP_MODELO_FECHOU || "narota_fechou";
const IDIOMA = "pt_BR";

export const CODIGO_VALIDO_MIN = 10;
const MAX_TENTATIVAS = 5;

type Componente = { type: string; sub_type?: string; index?: string; parameters: { type: "text"; text: string }[] };

/** Envia um modelo aprovado. Devolve o id da mensagem ou lança erro. Toda tentativa fica registrada. */
export async function enviarModelo(telefone: string, modelo: string, componentes: Componente[], referencia?: string) {
  const s = db()!;
  let wamid: string | null = null;
  let erro: string | null = null;
  try {
    const r = await fetch(`https://graph.facebook.com/${VERSAO()}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: telefone,
        type: "template",
        template: { name: modelo, language: { code: IDIOMA }, components: componentes },
      }),
    });
    const corpo = (await r.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string; code?: number } };
    if (!r.ok || !corpo.messages?.[0]?.id) erro = `${r.status} ${corpo.error?.code ?? ""} ${corpo.error?.message ?? ""}`.trim();
    else wamid = corpo.messages[0].id;
  } catch (e) {
    erro = e instanceof Error ? e.message : String(e);
  }
  await s.from("mensagens_whatsapp").insert({ telefone, modelo, referencia: referencia ?? null, wamid, erro: erro?.slice(0, 500) ?? null });
  if (erro) throw new Error(`WhatsApp: ${erro}`);
  return wamid!;
}

// Código de confirmação ------------------------------------------------------------

const segredo = () => process.env.WHATSAPP_TOKEN || process.env.SUPABASE_SERVICE_ROLE_KEY || "narota";
export const resumoCodigo = (telefone: string, codigo: string, chave = segredo()) =>
  createHmac("sha256", chave).update(`${telefone}:${codigo}`).digest("hex");

export const gerarCodigo = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

export async function telefoneConfirmado(telefone: string) {
  const s = db();
  if (!s) return false;
  const { data } = await s.from("telefones_confirmados").select("telefone").eq("telefone", telefone).maybeSingle();
  return !!data;
}

/** Cria o código, guarda só o resumo e manda pelo WhatsApp. */
export async function enviarCodigo(telefone: string) {
  const s = db()!;
  const codigo = gerarCodigo();
  const { error } = await s.from("codigos_telefone").insert({
    telefone,
    codigo_hash: resumoCodigo(telefone, codigo),
    expira_em: new Date(Date.now() + CODIGO_VALIDO_MIN * 60_000).toISOString(),
  });
  if (error) throw new Error(`codigos_telefone: ${error.message}`);
  await enviarModelo(
    telefone,
    modeloCodigo(),
    [
      { type: "body", parameters: [{ type: "text", text: codigo }] },
      { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: codigo }] },
    ],
    "codigo",
  );
}

export type ResultadoCodigo = "ok" | "errado" | "expirado" | "tentativas";

/** Confere o último código do número. Certo: marca o telefone como confirmado (e o selo dos perfis). */
export async function conferirCodigo(telefone: string, codigo: string): Promise<ResultadoCodigo> {
  const s = db()!;
  const { data } = await s
    .from("codigos_telefone")
    .select("id, codigo_hash, expira_em, tentativas, usado_em")
    .eq("telefone", telefone)
    .order("criado_em", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data || data.usado_em || new Date(data.expira_em).getTime() < Date.now()) return "expirado";
  if (data.tentativas >= MAX_TENTATIVAS) return "tentativas";
  const esperado = Buffer.from(data.codigo_hash);
  const recebido = Buffer.from(resumoCodigo(telefone, codigo.replace(/\D/g, "")));
  const certo = esperado.length === recebido.length && timingSafeEqual(esperado, recebido);
  if (!certo) {
    await s.from("codigos_telefone").update({ tentativas: data.tentativas + 1 }).eq("id", data.id);
    return data.tentativas + 1 >= MAX_TENTATIVAS ? "tentativas" : "errado";
  }
  await s.from("codigos_telefone").update({ usado_em: new Date().toISOString() }).eq("id", data.id);
  const r = await s.rpc("confirmar_telefone", { p_telefone: telefone });
  if (r.error) throw new Error(`confirmar_telefone: ${r.error.message}`);
  return "ok";
}

// "Fechou?" automático --------------------------------------------------------------

type LinhaPedido = {
  id: string;
  token_dono: string;
  token_clicou: string;
  telefone_clicou: string | null;
  estado_contratante: string;
  estado_profissional: string;
  avisado_dono_em: string | null;
  avisado_clicou_em: string | null;
  perfis: { titulo: string; categorias: { slug: string } | null; usuarios: { nome_publico: string; telefone: string | null; ativo: boolean } | null } | null;
  oportunidades: { titulo: string; usuarios: { telefone: string | null; ativo: boolean } | null } | null;
};

// Só pergunta a quem ainda não respondeu, ou respondeu "ainda não".
export const perguntavel = (estado: string) => estado === "aberto" || estado === "ainda_nao";

const curto = (t: string, n = 60) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

/** Texto da variável {{1}} do modelo: o que foi combinado, sem dados pessoais de quem clicou. */
export function assuntoDoPedido(
  p: {
    perfis: { titulo: string; categorias: { slug: string } | null; usuarios: { nome_publico: string } | null } | null;
    oportunidades: { titulo: string } | null;
  },
  para: "dono" | "clicou",
) {
  if (p.perfis) {
    const servico = p.perfis.categorias ? nomeCategoria(p.perfis.categorias.slug).toLowerCase() : curto(p.perfis.titulo, 40);
    return para === "dono"
      ? `um cliente te chamou pelo seu anúncio de ${servico}`
      : curto(`você chamou ${p.perfis.usuarios?.nome_publico.split(" ")[0] ?? "um profissional"} (${servico})`);
  }
  const vaga = curto(p.oportunidades?.titulo ?? "sua vaga", 40);
  return para === "dono" ? `alguém te chamou pela vaga "${vaga}"` : `você chamou pela vaga "${vaga}"`;
}

/**
 * Manda o "Fechou?" dos contatos que chegaram na data de perguntar.
 * Cada lado recebe uma vez por rodada; "ainda não" agenda de novo. No máximo 3 por número por rodada.
 */
export async function enviarPerguntasFechou(limite = 200) {
  const s = db()!;
  const { data, error } = await s
    .from("pedidos_contato")
    .select(
      "id, token_dono, token_clicou, telefone_clicou, estado_contratante, estado_profissional, avisado_dono_em, avisado_clicou_em, perfis(titulo, categorias(slug), usuarios(nome_publico, telefone, ativo)), oportunidades(titulo, usuarios(telefone, ativo))",
    )
    .lte("perguntar_em", new Date().toISOString())
    .gte("criado_em", new Date(Date.now() - 30 * 86400000).toISOString())
    .or("avisado_dono_em.is.null,avisado_clicou_em.is.null")
    .order("perguntar_em")
    .limit(limite);
  if (error) throw new Error(`pedidos: ${error.message}`);

  const porNumero = new Map<string, number>();
  const resultado = { enviados: 0, falhas: 0 };
  for (const p of (data ?? []) as unknown as LinhaPedido[]) {
    const ehPerfil = !!p.perfis;
    const estadoDono = ehPerfil ? p.estado_profissional : p.estado_contratante;
    const estadoClicou = ehPerfil ? p.estado_contratante : p.estado_profissional;
    const dono = ehPerfil ? p.perfis?.usuarios : p.oportunidades?.usuarios;
    const envios: { lado: "dono" | "clicou"; telefone: string; token: string }[] = [];
    if (!p.avisado_dono_em && perguntavel(estadoDono) && dono?.ativo && dono.telefone) envios.push({ lado: "dono", telefone: dono.telefone, token: p.token_dono });
    if (!p.avisado_clicou_em && perguntavel(estadoClicou) && p.telefone_clicou) envios.push({ lado: "clicou", telefone: p.telefone_clicou, token: p.token_clicou });

    // Lado sem para quem mandar (sem número, dono inativo ou já respondeu) sai da fila.
    // Sem isso, contatos sem telefone ficavam para sempre no começo da fila e os novos nunca eram avisados.
    const agora = new Date().toISOString();
    const encerrar: Record<string, string> = {};
    if (!p.avisado_dono_em && !envios.some((e) => e.lado === "dono")) encerrar.avisado_dono_em = agora;
    if (!p.avisado_clicou_em && !envios.some((e) => e.lado === "clicou")) encerrar.avisado_clicou_em = agora;
    if (Object.keys(encerrar).length) await s.from("pedidos_contato").update(encerrar).eq("id", p.id);

    let adiado = false;
    for (const e of envios) {
      const n = porNumero.get(e.telefone) ?? 0;
      if (n >= 3) {
        // Passou de 3 para o mesmo número: tenta amanhã, no fim da fila, para não travar os outros.
        if (!adiado) await s.from("pedidos_contato").update({ perguntar_em: new Date(Date.now() + 86400000).toISOString() }).eq("id", p.id);
        adiado = true;
        continue;
      }
      porNumero.set(e.telefone, n + 1);
      try {
        await enviarModelo(
          e.telefone,
          modeloFechou(),
          [
            { type: "body", parameters: [{ type: "text", text: assuntoDoPedido(p, e.lado) }] },
            { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: e.token }] },
          ],
          `fechou:${p.id}:${e.lado}`,
        );
        await s.from("pedidos_contato").update({ [e.lado === "dono" ? "avisado_dono_em" : "avisado_clicou_em"]: new Date().toISOString() }).eq("id", p.id);
        resultado.enviados++;
      } catch (err) {
        console.error("[fechou]", err);
        resultado.falhas++;
      }
    }
  }
  return resultado;
}

/** Link que vai no botão do modelo (para conferir na hora de cadastrar o modelo na Meta). */
export const linkFechou = (token: string) => `${urlDoSite()}/f/${token}`;
