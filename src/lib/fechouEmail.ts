import "server-only";
import { emailPublicoAtivo } from "./avisar";
import { avisar } from "./avisos";
import { hojeBrasilia } from "./dias";
import { db } from "./repo";
import { assuntoDoPedido, perguntavel, whatsappAtivo } from "./whatsapp";

/** Por pessoa e por rodada, como no WhatsApp: o resto fica para amanhã. */
export const MAX_FECHOU_POR_PESSOA = 3;
/** Teto da rodada: o e-mail gratuito tem limite por dia e a rota tem 60 segundos para tudo. */
const MAX_EMAILS = 30;
const TEMPO_MS = 20_000;

type Linha = {
  id: string;
  token_dono: string;
  token_clicou: string;
  usuario_id: string | null;
  telefone_clicou: string | null;
  estado_contratante: string;
  estado_profissional: string;
  avisado_dono_em: string | null;
  avisado_clicou_em: string | null;
  perfis: { usuario_id: string; titulo: string; categorias: { slug: string } | null; usuarios: { nome_publico: string; telefone: string | null; ativo: boolean } | null } | null;
  oportunidades: { contratante_id: string; titulo: string; usuarios: { telefone: string | null; ativo: boolean } | null } | null;
};
type Lado = "dono" | "clicou";

/**
 * O "Fechou?" por e-mail, para quem o WhatsApp automático não alcança: todo mundo enquanto ele está desligado,
 * e só quem não deixou número depois de ligado. Usa o mesmo link /f/<token> e a mesma marca de "já perguntado",
 * então ninguém recebe a mesma pergunta pelos dois caminhos.
 */
export async function enviarFechouPorEmail(limite = 200) {
  const s = db()!;
  const resultado = { enviados: 0, falhas: 0 };
  if (!emailPublicoAtivo()) return resultado;
  const comWhatsapp = whatsappAtivo();
  const inicio = Date.now();
  const { data, error } = await s
    .from("pedidos_contato")
    .select(
      "id, token_dono, token_clicou, usuario_id, telefone_clicou, estado_contratante, estado_profissional, avisado_dono_em, avisado_clicou_em, perfis(usuario_id, titulo, categorias(slug), usuarios(nome_publico, telefone, ativo)), oportunidades(contratante_id, titulo, usuarios(telefone, ativo))",
    )
    .lte("perguntar_em", new Date().toISOString())
    .gte("criado_em", new Date(Date.now() - 30 * 86400000).toISOString())
    .or("avisado_dono_em.is.null,avisado_clicou_em.is.null")
    .order("perguntar_em")
    .limit(limite);
  if (error) throw new Error(`pedidos: ${error.message}`);
  const pedidos = (data ?? []) as unknown as Linha[];

  const conta = (p: Linha, lado: Lado) => (lado === "dono" ? p.perfis?.usuario_id ?? p.oportunidades?.contratante_id : p.usuario_id) ?? null;
  const ids = [...new Set(pedidos.flatMap((p) => [conta(p, "dono"), conta(p, "clicou")]).filter((x): x is string => !!x))];
  const emails = new Map<string, string>();
  // Em partes, para a lista de ids caber no endereço da consulta.
  for (let i = 0; i < ids.length; i += 100) {
    const u = await s.from("usuarios").select("id, email, avisos, ativo").in("id", ids.slice(i, i + 100));
    if (u.error) throw new Error(`usuarios: ${u.error.message}`);
    for (const x of u.data ?? []) if (x.email && x.avisos && x.ativo) emails.set(x.id as string, x.email as string);
  }

  const porPessoa = new Map<string, number>();
  const hoje = hojeBrasilia(new Date());
  for (const p of pedidos) {
    const ehPerfil = !!p.perfis;
    const marcas: Record<string, string> = {};
    let adiar = false;
    for (const lado of ["dono", "clicou"] as const) {
      const coluna = lado === "dono" ? "avisado_dono_em" : "avisado_clicou_em";
      if (p[coluna]) continue;
      const estado = (lado === "dono") === ehPerfil ? p.estado_profissional : p.estado_contratante;
      const dono = (p.perfis ?? p.oportunidades)?.usuarios;
      const telefone = lado === "dono" ? (dono?.ativo ? dono.telefone : null) : p.telefone_clicou;
      // Com o WhatsApp ligado e número na mão, quem pergunta é ele.
      if (comWhatsapp && telefone && perguntavel(estado)) continue;
      const pessoa = conta(p, lado);
      const email = pessoa ? emails.get(pessoa) : undefined;
      if (!perguntavel(estado) || !pessoa || !email) {
        // Já respondeu ou não tem para onde mandar: sai da fila, para não travar os contatos novos.
        marcas[coluna] = new Date().toISOString();
        continue;
      }
      if (resultado.enviados + resultado.falhas >= MAX_EMAILS || Date.now() - inicio > TEMPO_MS) continue;
      const n = porPessoa.get(pessoa) ?? 0;
      if (n >= MAX_FECHOU_POR_PESSOA) {
        adiar = true;
        continue;
      }
      porPessoa.set(pessoa, n + 1);
      const oQue = assuntoDoPedido(p, lado);
      const saiu = await avisar(
        { email },
        {
          chave: `fechou:${p.id}:${lado}:${hoje}`,
          assunto: "fechou o serviço?",
          texto: `Há alguns dias ${oQue}. Deu certo? Responda em um toque, sem senha. Quem fechou pode avaliar o outro lado.`,
          caminho: `/f/${lado === "dono" ? p.token_dono : p.token_clicou}`,
        },
      );
      if (saiu) {
        marcas[coluna] = new Date().toISOString();
        resultado.enviados++;
      } else resultado.falhas++; // Tenta de novo na rodada de amanhã.
    }
    const mudar = { ...marcas, ...(adiar ? { perguntar_em: new Date(Date.now() + 86400000).toISOString() } : {}) };
    if (Object.keys(mudar).length) {
      const { error: e } = await s.from("pedidos_contato").update(mudar).eq("id", p.id);
      if (e) console.error("[fechou e-mail]", e.message);
    }
  }
  return resultado;
}
