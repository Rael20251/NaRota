import "server-only";
import { db } from "./repo";

/**
 * "Fundadores da região": os primeiros anúncios aprovados de cada profissão em cada cidade
 * ganham o selo "Fundador" (para sempre) e 30 dias de destaque grátis.
 */
export const FUNDADORES_POR_CIDADE = 10;
export const DIAS_DESTAQUE_FUNDADOR = 30;

type Cliente = NonNullable<ReturnType<typeof db>>;

/** Quantos fundadores já existem da profissão (id da categoria) em cada cidade (id da região). */
async function fundadoresPorRegiao(s: Cliente, categoriaId: number, regiaoIds: number[]) {
  const conta = new Map<number, number>(regiaoIds.map((r) => [r, 0]));
  if (!regiaoIds.length) return conta;
  const { data, error } = await s
    .from("perfil_regioes")
    .select("regiao_id, perfis!inner(categoria_id, fundador_em)")
    .in("regiao_id", regiaoIds)
    .eq("perfis.categoria_id", categoriaId)
    .not("perfis.fundador_em", "is", null)
    .limit(2000);
  if (error) throw new Error(`fundadores: ${error.message}`);
  for (const l of data ?? []) conta.set(l.regiao_id as number, (conta.get(l.regiao_id as number) ?? 0) + 1);
  return conta;
}

/**
 * Anúncio aprovado: vira fundador se, em alguma das cidades onde atende, a profissão ainda tem vaga.
 * Quem já é fundador continua fundador (uma edição aprovada de novo não dá outro destaque).
 */
export async function marcarFundador(perfilId: string): Promise<boolean> {
  const s = db();
  if (!s) return false;
  const { data: p } = await s.from("perfis").select("categoria_id, fundador_em, status, usuario_id").eq("id", perfilId).maybeSingle();
  if (!p || p.fundador_em || p.status !== "publicado") return false;
  const { data: regs } = await s.from("perfil_regioes").select("regiao_id").eq("perfil_id", perfilId);
  const ids = (regs ?? []).map((r) => r.regiao_id as number);
  const conta = await fundadoresPorRegiao(s, p.categoria_id as number, ids);
  if (![...conta.values()].some((n) => n < FUNDADORES_POR_CIDADE)) return false;
  const agora = new Date();
  // Marca só se ainda não estava marcado (duas aprovações seguidas não dão dois destaques).
  const { data: marcado, error } = await s.from("perfis").update({ fundador_em: agora.toISOString() }).eq("id", perfilId).is("fundador_em", null).select("id");
  if (error) throw new Error(`marcarFundador: ${error.message}`);
  if (!marcado?.length) return false;
  const fim = new Date(agora.getTime() + DIAS_DESTAQUE_FUNDADOR * 86400000);
  const { error: e2 } = await s.from("destaques").insert({
    perfil_id: perfilId,
    produto: "fundador",
    valor_centavos: 0,
    inicio: agora.toISOString(),
    fim: fim.toISOString(),
    pagamento: "pago",
  });
  if (e2) console.error("[fundador destaque]", e2.message);
  return true;
}

export type VagaFundador = { categoria: string; regiao: string; restantes: number };

/** Vagas de fundador ainda abertas em cada profissão × cidade pedida (para a página /profissionais). */
export async function vagasFundador(categorias: string[], regioes: string[]): Promise<VagaFundador[]> {
  const s = db();
  const todas = categorias.flatMap((categoria) => regioes.map((regiao) => ({ categoria, regiao })));
  if (!s) return todas.map((v, i) => ({ ...v, restantes: FUNDADORES_POR_CIDADE - ((i * 3) % 7) }));
  const [{ data: cats }, { data: regs }] = await Promise.all([
    s.from("categorias").select("id, slug").in("slug", categorias),
    s.from("regioes").select("id, slug").in("slug", regioes),
  ]);
  const idCat = new Map((cats ?? []).map((c) => [c.slug as string, c.id as number]));
  const idReg = new Map((regs ?? []).map((r) => [r.slug as string, r.id as number]));
  // Uma consulta por profissão, todas ao mesmo tempo.
  const porCategoria = await Promise.all(
    categorias.map(async (categoria) => {
      const cid = idCat.get(categoria);
      if (cid === undefined) return [];
      const conta = await fundadoresPorRegiao(s, cid, regioes.map((r) => idReg.get(r)).filter((x): x is number => x !== undefined));
      return regioes.flatMap((regiao) => {
        const rid = idReg.get(regiao);
        return rid === undefined ? [] : [{ categoria, regiao, restantes: Math.max(0, FUNDADORES_POR_CIDADE - (conta.get(rid) ?? 0)) }];
      });
    }),
  );
  return porCategoria.flat();
}
