import "server-only";
import { avisarUsuario } from "./avisos";
import { hojeBrasilia } from "./dias";
import { db } from "./repo";

/** Vaga sem data: pergunta depois de 30 dias e encerra 7 dias depois, se ninguém renovar. */
export const DIAS_PERGUNTAR = 30;
export const DIAS_PARA_RESPONDER = 7;
/** Quem não recebe avisos nunca foi perguntado: a vaga encerra sozinha neste prazo. */
export const DIAS_LIMITE = 60;

const diasAtras = (d: number, agora: Date) => new Date(agora.getTime() - d * 86400000).toISOString();

/**
 * Encerra vagas que já passaram e cuida das que não têm data. Além de limpar a lista,
 * libera a vaga do plano grátis: antes, uma diária de ontem impedia publicar a de amanhã.
 */
export async function vencerVagas(agora = new Date()) {
  const s = db();
  if (!s) return { encerradas: 0, perguntadas: 0 };
  const hoje = hojeBrasilia(agora);
  const encerrar = async (ids: string[]) => {
    if (!ids.length) return 0;
    const { error, count } = await s.from("oportunidades").update({ status: "encerrada" }, { count: "exact" }).in("id", ids).eq("status", "aberta");
    if (error) throw new Error(`encerrar vagas: ${error.message}`);
    return count ?? 0;
  };

  const passadas = await s
    .from("oportunidades")
    .select("id, data_inicio, data_fim")
    .eq("status", "aberta")
    .eq("data_flexivel", false)
    .lt("data_inicio", hoje)
    .limit(500);
  if (passadas.error) throw new Error(`vagas passadas: ${passadas.error.message}`);
  let encerradas = await encerrar((passadas.data ?? []).filter((v) => ((v.data_fim ?? v.data_inicio) as string) < hoje).map((v) => v.id as string));

  const { data, error } = await s
    .from("oportunidades")
    .select("id, titulo, contratante_id, criado_em")
    .eq("status", "aberta")
    .or("data_flexivel.eq.true,data_inicio.is.null")
    .lte("criado_em", diasAtras(DIAS_PERGUNTAR, agora))
    .order("criado_em")
    .limit(100);
  if (error) throw new Error(`vagas sem data: ${error.message}`);
  const abertas = data ?? [];
  if (!abertas.length) return { encerradas, perguntadas: 0 };
  // A data entra na chave: vaga renovada é perguntada de novo no mês seguinte.
  const chave = (v: { id: string; criado_em: string }) => `vaga30:${v.id}:${v.criado_em.slice(0, 10)}`;
  const marcas = await s.from("avisos_enviados").select("chave, enviado_em").in("chave", abertas.map((v) => chave(v as { id: string; criado_em: string })));
  if (marcas.error) throw new Error(`avisos das vagas: ${marcas.error.message}`);
  const avisada = new Map((marcas.data ?? []).map((m) => [m.chave as string, m.enviado_em as string]));

  const vencidas: string[] = [];
  let perguntadas = 0;
  for (const v of abertas as { id: string; titulo: string; contratante_id: string; criado_em: string }[]) {
    const em = avisada.get(chave(v));
    if ((em && em <= diasAtras(DIAS_PARA_RESPONDER, agora)) || v.criado_em <= diasAtras(DIAS_LIMITE, agora)) {
      vencidas.push(v.id);
    } else if (!em) {
      const ok = await avisarUsuario(v.contratante_id, {
        chave: chave(v),
        assunto: "sua vaga ainda está aberta?",
        texto: `Faz um mês que a vaga "${v.titulo}" está no ar. Ainda precisa? Toque em Renovar em Minha conta. Sem resposta, ela encerra em ${DIAS_PARA_RESPONDER} dias, para ninguém te chamar à toa.`,
        caminho: "/conta#vagas",
      });
      if (ok) perguntadas++;
    }
  }
  encerradas += await encerrar(vencidas);
  return { encerradas, perguntadas };
}

/** O dono diz que ainda precisa: a vaga volta a contar do zero. Só para vagas sem data e com mais de 25 dias, para não virar um jeito de subir na lista. */
export async function renovarVaga(usuarioId: string, id: string, agora = new Date()) {
  const s = db();
  if (!s) return true;
  const { error, count } = await s
    .from("oportunidades")
    .update({ criado_em: agora.toISOString() }, { count: "exact" })
    .eq("id", id)
    .eq("contratante_id", usuarioId)
    .eq("status", "aberta")
    .or("data_flexivel.eq.true,data_inicio.is.null")
    .lte("criado_em", diasAtras(DIAS_PERGUNTAR - 5, agora));
  if (error) throw new Error(`renovarVaga: ${error.message}`);
  return (count ?? 0) > 0;
}
