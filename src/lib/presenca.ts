import "server-only";
import { avisarLadoDoPedido } from "./lembretes";
import { hojeBrasilia, somarDias } from "./dias";
import { db, type ResumoPedido } from "./repo";

/**
 * Dia do serviço, confirmação da véspera ("vou / não vou") e comparecimento.
 * É daqui que sai o "Compareceu em X de Y" do perfil.
 */
export type EstadoServico = { dataServico: string | null; presenca: "vou" | "nao_vou" | null; compareceu: boolean | null; perfilId: string | null };

export async function estadoServico(id: string): Promise<EstadoServico> {
  const s = db();
  if (!s) return { dataServico: null, presenca: null, compareceu: null, perfilId: null };
  const { data } = await s.from("pedidos_contato").select("data_servico, presenca, compareceu, perfil_id").eq("id", id).maybeSingle();
  return { dataServico: (data?.data_servico as string) ?? null, presenca: (data?.presenca as EstadoServico["presenca"]) ?? null, compareceu: (data?.compareceu as boolean | null) ?? null, perfilId: (data?.perfil_id as string) ?? null };
}

/** Qualquer das partes pode informar o dia combinado (até 60 dias para a frente). */
export async function definirDataServico(pedido: ResumoPedido, dia: string) {
  const s = db();
  if (!s) return true;
  const hoje = hojeBrasilia();
  if (dia < somarDias(hoje, -7) || dia > somarDias(hoje, 60)) return false;
  const { error, count } = await s.from("pedidos_contato").update({ data_servico: dia, presenca: null }, { count: "exact" }).eq("id", pedido.id);
  if (error) throw new Error(`definirDataServico: ${error.message}`);
  return (count ?? 0) > 0;
}

/** Só o profissional diz se vai. "Não vou" avisa o contratante na hora. */
export async function responderPresenca(pedido: ResumoPedido, presenca: "vou" | "nao_vou") {
  const s = db();
  if (!s) return true;
  if (pedido.papel !== "profissional") return false;
  const { error, count } = await s.from("pedidos_contato").update({ presenca }, { count: "exact" }).eq("id", pedido.id).not("data_servico", "is", null);
  if (error) throw new Error(`responderPresenca: ${error.message}`);
  if ((count ?? 0) > 0 && presenca === "nao_vou") {
    await avisarLadoDoPedido(pedido.id, "contratante", (token) => ({
      chave: `nao_vou:${pedido.id}`,
      assunto: "o profissional avisou que não vai poder ir",
      texto: "O profissional que você combinou pelo NaRota avisou que não vai poder ir. Veja outras opções perto de você.",
      caminho: `/presenca/${token}`,
    }));
  }
  return (count ?? 0) > 0;
}

/** Só o contratante diz se o profissional compareceu, e só a partir do dia do serviço. */
export async function responderComparecimento(pedido: ResumoPedido, compareceu: boolean) {
  const s = db();
  if (!s) return true;
  if (pedido.papel !== "contratante") return false;
  const { error, count } = await s
    .from("pedidos_contato")
    .update({ compareceu }, { count: "exact" })
    .eq("id", pedido.id)
    .lte("data_servico", hojeBrasilia());
  if (error) throw new Error(`responderComparecimento: ${error.message}`);
  return (count ?? 0) > 0;
}
