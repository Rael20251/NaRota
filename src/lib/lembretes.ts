import "server-only";
import { avisar, avisarUsuario, avisosAtivos, type Aviso } from "./avisos";
import { nomeCategoria, naRegiao, nomeRegiao } from "./catalogo";
import { ehSegunda, hojeBrasilia, semanaDoAno, somarDias } from "./dias";
import { db } from "./repo";
import { agendaDoDia } from "./agenda";
import { textoLembreteAgenda } from "./agendaTexto";

/**
 * Lembretes automáticos, rodados uma vez por dia pelo cron da Vercel (/api/cron/diario),
 * e avisos na hora (anúncio aprovado, vaga nova, pedido de orçamento).
 */

type LinhaPedidoAviso = {
  id: string;
  token_dono: string;
  token_clicou: string;
  usuario_id: string | null;
  telefone_clicou: string | null;
  perfil_id: string | null;
  perfis: { usuario_id: string; titulo: string; usuarios: { nome_publico: string } | null } | null;
  oportunidades: { contratante_id: string; titulo: string } | null;
};

const COLUNAS = "id, token_dono, token_clicou, usuario_id, telefone_clicou, perfil_id, perfis(usuario_id, titulo, usuarios(nome_publico)), oportunidades(contratante_id, titulo)";

/**
 * Quem é cada parte de um contato: no perfil, o dono é o profissional e quem clicou é o contratante;
 * na vaga, o dono é o contratante e quem clicou é o profissional.
 */
export function ladoDoPapel(p: Pick<LinhaPedidoAviso, "perfil_id">, papel: "profissional" | "contratante"): "dono" | "clicou" {
  const donoEhProfissional = !!p.perfil_id;
  return (papel === "profissional") === donoEhProfissional ? "dono" : "clicou";
}

async function enviarParaLado(p: LinhaPedidoAviso, lado: "dono" | "clicou", aviso: Aviso) {
  if (lado === "dono") {
    const dono = p.perfis?.usuario_id ?? p.oportunidades?.contratante_id;
    return dono ? avisarUsuario(dono, aviso) : false;
  }
  if (p.usuario_id) return avisarUsuario(p.usuario_id, aviso);
  return p.telefone_clicou ? avisar({ telefone: p.telefone_clicou }, aviso) : false;
}

/** Quem recebe o aviso de um lado do contato (para limitar quantos avisos a mesma pessoa recebe por dia). */
export function destinoDoLado(p: LinhaPedidoAviso, lado: "dono" | "clicou") {
  if (lado === "dono") return p.perfis?.usuario_id ?? p.oportunidades?.contratante_id ?? null;
  return p.usuario_id ?? p.telefone_clicou ?? null;
}

/** No máximo esta quantidade de lembretes de véspera para a mesma pessoa por rodada. */
export const MAX_VESPERA_POR_PESSOA = 2;

/** Avisa uma das partes de um contato. `montar` recebe o token do link daquela parte. */
export async function avisarLadoDoPedido(pedidoId: string, papel: "profissional" | "contratante", montar: (token: string) => Aviso) {
  const s = db();
  if (!s || !avisosAtivos()) return false;
  const { data } = await s.from("pedidos_contato").select(COLUNAS).eq("id", pedidoId).maybeSingle();
  if (!data) return false;
  const p = data as unknown as LinhaPedidoAviso;
  const lado = ladoDoPapel(p, papel);
  return enviarParaLado(p, lado, montar(lado === "dono" ? p.token_dono : p.token_clicou));
}

const assunto = (p: LinhaPedidoAviso) =>
  p.perfis ? `${p.perfis.usuarios?.nome_publico.split(" ")[0] ?? "o profissional"} (${p.perfis.titulo})` : `a vaga "${p.oportunidades?.titulo ?? ""}"`;

// Avisos na hora ---------------------------------------------------------------------

export async function avisarAnuncioAprovado(perfilId: string, fundador = false) {
  const s = db();
  if (!s) return;
  const { data } = await s.from("perfis").select("usuario_id, titulo").eq("id", perfilId).maybeSingle();
  if (!data) return;
  await avisarUsuario(data.usuario_id as string, {
    chave: `aprovado:${perfilId}`,
    assunto: "seu anúncio está no ar",
    texto: fundador
      ? `Seu anúncio "${data.titulo}" foi aprovado! Você é um dos Fundadores da região: ganhou o selo Fundador e 3 meses de plano Pro, com até 10 anúncios e 10 vagas abertas. Em Minha conta, baixe seu cartão com QR (Kit do profissional) e poste no status do WhatsApp.`
      : `Seu anúncio "${data.titulo}" foi aprovado e já aparece na busca do NaRota. Em Minha conta, baixe seu cartão com QR (Kit do profissional) e poste no status do WhatsApp.`,
    caminho: `/profissional/${perfilId}`,
  });
}

/** A equipe olhou a mudança de um anúncio que já estava no ar. */
export async function avisarEdicaoRevisada(perfilId: string, versao: string, aprovada: boolean) {
  const s = db();
  if (!s) return;
  const { data } = await s.from("perfis").select("usuario_id, titulo").eq("id", perfilId).maybeSingle();
  if (!data) return;
  await avisarUsuario(data.usuario_id as string, {
    chave: `edicao:${versao}`,
    assunto: aprovada ? "sua mudança está no ar" : "sua mudança não foi aprovada",
    texto: aprovada
      ? `A mudança no anúncio "${data.titulo}" foi aprovada e já aparece na busca do NaRota.`
      : `A mudança no anúncio "${data.titulo}" não foi aprovada. A versão de antes continua no ar. Se tiver dúvida, fale com a gente pela página de Ajuda.`,
    caminho: aprovada ? `/profissional/${perfilId}` : "/conta",
  });
}

/** Vaga aprovada: avisa até 50 profissionais com anúncio na mesma categoria e região. */
export async function avisarVagaNova(vagaId: string) {
  const s = db();
  if (!s || !avisosAtivos()) return;
  const { data: v } = await s.from("vw_oportunidades").select("categoria, regiao, titulo").eq("id", vagaId).maybeSingle();
  if (!v) return;
  const { data: perfis } = await s
    .from("vw_perfis")
    .select("usuario_id")
    .eq("status", "publicado")
    .eq("categoria", v.categoria)
    .contains("regioes", [v.regiao])
    .limit(50);
  const vistos = new Set<string>();
  for (const p of perfis ?? []) {
    const u = p.usuario_id as string;
    if (vistos.has(u)) continue;
    vistos.add(u);
    await avisarUsuario(u, {
      chave: `vaga:${vagaId}:${u}`,
      assunto: `vaga nova de ${nomeCategoria(v.categoria).toLowerCase()} ${naRegiao(v.regiao)}`,
      texto: `Apareceu uma vaga perto de você: "${v.titulo}" (${nomeRegiao(v.regiao)}). Quem chama primeiro tem mais chance.`,
      caminho: `/oportunidade/${vagaId}`,
    });
  }
}

// Lembretes diários ----------------------------------------------------------------

/** Véspera: pergunta ao profissional se vai e avisa o contratante. */
async function vespera(amanha: string) {
  const s = db()!;
  const { data } = await s
    .from("pedidos_contato")
    .select(COLUNAS)
    .eq("data_servico", amanha)
    .or("estado_contratante.eq.fechou,estado_profissional.eq.fechou")
    .limit(300);
  let n = 0;
  // Sem limite por pessoa, vários contatos (até anônimos) com a mesma data faziam o mesmo dono receber dezenas de lembretes.
  const porPessoa = new Map<string, number>();
  const cabe = (p: LinhaPedidoAviso, lado: "dono" | "clicou") => {
    const destino = destinoDoLado(p, lado);
    if (!destino) return true;
    const k = porPessoa.get(destino) ?? 0;
    if (k >= MAX_VESPERA_POR_PESSOA) return false;
    porPessoa.set(destino, k + 1);
    return true;
  };
  for (const p of (data ?? []) as unknown as LinhaPedidoAviso[]) {
    const prof = ladoDoPapel(p, "profissional");
    const cont = ladoDoPapel(p, "contratante");
    const tProf = prof === "dono" ? p.token_dono : p.token_clicou;
    const tCont = cont === "dono" ? p.token_dono : p.token_clicou;
    if (
      cabe(p, prof) &&
      await enviarParaLado(p, prof, {
        chave: `vespera:${p.id}:prof`,
        assunto: "seu serviço é amanhã",
        texto: `Amanhã tem o serviço combinado pelo NaRota (${assunto(p)}). Confirme se vai, para o cliente ficar tranquilo.`,
        caminho: `/presenca/${tProf}`,
      })
    )
      n++;
    if (
      cabe(p, cont) &&
      await enviarParaLado(p, cont, {
        chave: `vespera:${p.id}:cont`,
        assunto: "seu serviço é amanhã",
        texto: `Lembrete: amanhã é o dia do serviço combinado pelo NaRota (${assunto(p)}). Veja se o profissional já confirmou.`,
        caminho: `/presenca/${tCont}`,
      })
    )
      n++;
  }
  return n;
}

type Estados = { estado_contratante: string; estado_profissional: string };

/**
 * Na vaga, a data vem do anúncio e vale para todo mundo que clicou: só pergunta de quem alguém disse que fechou.
 * No perfil, a data foi marcada pelas próprias partes: pergunta sempre, menos se o cliente disse que não fechou.
 */
export function vaiPerguntarSeCompareceu(p: Pick<LinhaPedidoAviso, "perfil_id"> & Estados) {
  if (p.estado_contratante === "nao_fechou") return false;
  return !!p.perfil_id || p.estado_contratante === "fechou" || p.estado_profissional === "fechou";
}

/** Dia seguinte ao serviço: pergunta ao contratante se o profissional compareceu. */
async function compareceu(ontem: string) {
  const s = db()!;
  const { data } = await s.from("pedidos_contato").select(`${COLUNAS}, estado_contratante, estado_profissional`).eq("data_servico", ontem).is("compareceu", null).limit(300);
  let n = 0;
  for (const p of (data ?? []) as unknown as (LinhaPedidoAviso & Estados)[]) {
    if (!vaiPerguntarSeCompareceu(p)) continue;
    const cont = ladoDoPapel(p, "contratante");
    const ok = await enviarParaLado(p, cont, {
      chave: `compareceu:${p.id}`,
      assunto: "o profissional compareceu?",
      texto: `Como foi o serviço de ontem (${assunto(p)})? Conte se o profissional compareceu e avalie. Leva 1 minuto.`,
      caminho: `/presenca/${cont === "dono" ? p.token_dono : p.token_clicou}`,
    });
    if (ok) n++;
  }
  return n;
}

/** Dias depois de um serviço que deu certo para lembrar o cliente de chamar o mesmo profissional de novo. */
export const DIAS_CHAMAR_DE_NOVO = 14;

/**
 * "Chamar de novo": duas semanas depois de um serviço em que o profissional compareceu,
 * lembra o cliente (uma vez por contato) com o link do anúncio, se ele continua no ar e sem pausa.
 */
async function chamarDeNovo(dia: string) {
  const s = db()!;
  const { data } = await s
    .from("pedidos_contato")
    .select(`${COLUNAS}, perfil:perfis(status, pausado)`)
    .eq("data_servico", dia)
    .eq("compareceu", true)
    .not("perfil_id", "is", null)
    .limit(300);
  let n = 0;
  type Linha = LinhaPedidoAviso & { perfil: { status: string; pausado: boolean } | null };
  for (const p of (data ?? []) as unknown as Linha[]) {
    if (p.perfil?.status !== "publicado" || p.perfil.pausado) continue;
    const nome = p.perfis?.usuarios?.nome_publico?.split(" ")[0] ?? "o profissional";
    const ok = await enviarParaLado(p, "clicou", {
      chave: `de_novo:${p.id}`,
      assunto: `precisa de ${nome} de novo?`,
      texto: `Faz duas semanas do serviço com ${nome} (${assunto(p)}). Se precisar de novo, é só chamar pelo mesmo link: sem procurar, sem taxa.`,
      caminho: `/profissional/${p.perfil_id}`,
    });
    if (ok) n++;
  }
  return n;
}

/** Quem disse que fechou e não avaliou em 3 dias recebe um segundo lembrete (uma vez). */
async function avaliarDeNovo() {
  const s = db()!;
  const desde = new Date(Date.now() - 30 * 86400000).toISOString();
  const ate = new Date(Date.now() - 3 * 86400000).toISOString();
  const { data } = await s
    .from("pedidos_contato")
    .select(`${COLUNAS}, estado_contratante, estado_profissional, avaliacoes(papel)`)
    .gte("criado_em", desde)
    .lte("perguntado_em", ate)
    .or("estado_contratante.eq.fechou,estado_profissional.eq.fechou")
    .limit(300);
  let n = 0;
  type Linha = LinhaPedidoAviso & { estado_contratante: string; estado_profissional: string; avaliacoes: { papel: string }[] };
  for (const p of (data ?? []) as unknown as Linha[]) {
    for (const papel of ["contratante", "profissional"] as const) {
      const estado = papel === "contratante" ? p.estado_contratante : p.estado_profissional;
      // Quem é contratante avalia o profissional, e vice-versa.
      const avaliado = papel === "contratante" ? "profissional" : "contratante";
      if (estado !== "fechou" || p.avaliacoes.some((a) => a.papel === avaliado)) continue;
      const lado = ladoDoPapel(p, papel);
      const token = lado === "dono" ? p.token_dono : p.token_clicou;
      const ok = await enviarParaLado(p, lado, {
        chave: `avaliar2:${p.id}:${papel}`,
        assunto: "falta só a sua avaliação",
        texto: `Você confirmou que fechou o serviço (${assunto(p)}). Conte como foi: sua avaliação ajuda os vizinhos a escolher.`,
        caminho: `/avaliar/${p.id}?t=${token}`,
      });
      if (ok) n++;
    }
  }
  return n;
}

/** Destaque que acaba em até 2 dias: avisa o dono com o link para renovar. */
async function destaqueAcabando() {
  const s = db()!;
  const agora = Date.now();
  const { data } = await s
    .from("destaques")
    .select("id, fim, perfil_id, oportunidade_id, perfis(usuario_id, titulo), oportunidades(contratante_id, titulo)")
    .eq("pagamento", "pago")
    .gte("fim", new Date(agora).toISOString())
    .lte("fim", new Date(agora + 2 * 86400000).toISOString())
    .limit(200);
  let n = 0;
  type Linha = { id: string; perfil_id: string | null; oportunidade_id: string | null; perfis: { usuario_id: string; titulo: string } | null; oportunidades: { contratante_id: string; titulo: string } | null };
  for (const d of (data ?? []) as unknown as Linha[]) {
    const dono = d.perfis?.usuario_id ?? d.oportunidades?.contratante_id;
    if (!dono) continue;
    // Já comprou a renovação? Não avisa.
    const alvo = d.perfil_id ? { col: "perfil_id", id: d.perfil_id } : { col: "oportunidade_id", id: d.oportunidade_id! };
    const { count } = await s.from("destaques").select("id", { count: "exact", head: true }).eq(alvo.col, alvo.id).eq("pagamento", "pago").gt("fim", new Date(agora + 2 * 86400000).toISOString());
    if (count) continue;
    const ok = await avisarUsuario(dono, {
      chave: `destaque_fim:${d.id}`,
      assunto: "seu destaque acaba em breve",
      texto: `O destaque de "${d.perfis?.titulo ?? d.oportunidades?.titulo}" acaba em até 2 dias. Para continuar no topo da busca, renove com Pix.`,
      caminho: d.perfil_id ? `/destaque/pagar?plano=perfil_30d&perfil=${d.perfil_id}` : `/destaque/pagar?plano=vaga&vaga=${d.oportunidade_id}`,
    });
    if (ok) n++;
  }
  return n;
}

/** Anúncio sem mudança há 30 dias: sugere conferir preço, dias e regiões (no máximo 1 por mês). */
async function atualizarAnuncio(mes: string) {
  const s = db()!;
  const { data } = await s
    .from("perfis")
    .select("id, usuario_id, titulo")
    .eq("status", "publicado")
    .eq("pausado", false)
    .lte("atualizado_em", new Date(Date.now() - 30 * 86400000).toISOString())
    .limit(200);
  let n = 0;
  for (const p of data ?? []) {
    const ok = await avisarUsuario(p.usuario_id as string, {
      chave: `atualizar:${p.id}:${mes}`,
      assunto: "seu anúncio está atualizado?",
      texto: `Faz um mês que o anúncio "${p.titulo}" não muda. Confira preço, dias e regiões, e ponha fotos novas: anúncio atualizado recebe mais chamadas.`,
      caminho: "/ofereco?editar=1",
    });
    if (ok) n++;
  }
  return n;
}

/** Toda segunda: resumo da semana para profissionais e motoristas parceiros. */
async function resumoSemanal(semana: string) {
  const s = db()!;
  const desde = new Date(Date.now() - 7 * 86400000).toISOString();
  const desdeDia = somarDias(hojeBrasilia(), -7);
  let n = 0;
  const { data: perfis } = await s.from("perfis").select("id, usuario_id, titulo").eq("status", "publicado").limit(500);
  for (const p of perfis ?? []) {
    const [v, c] = await Promise.all([
      s.from("perfil_visitas").select("visitas").eq("perfil_id", p.id).gte("dia", desdeDia),
      s.from("pedidos_contato").select("id", { count: "exact", head: true }).eq("perfil_id", p.id).gte("criado_em", desde),
    ]);
    const visitas = (v.data ?? []).reduce((t, x) => t + Number(x.visitas), 0);
    const contatos = c.count ?? 0;
    if (!visitas && !contatos) continue;
    const ok = await avisarUsuario(p.usuario_id as string, {
      chave: `resumo:${p.usuario_id}:${semana}`,
      assunto: "sua semana no NaRota",
      texto: `Na última semana, ${visitas} ${visitas === 1 ? "pessoa viu" : "pessoas viram"} seu anúncio e ${contatos} ${contatos === 1 ? "chamou" : "chamaram"} no WhatsApp. Veja dicas para receber mais chamadas.`,
      caminho: "/conta#desempenho",
    });
    if (ok) n++;
  }
  const { data: motoristas } = await s.from("motoristas").select("id, codigo, usuario_id").eq("status", "ativo").not("usuario_id", "is", null).limit(200);
  for (const m of motoristas ?? []) {
    const { count } = await s.from("acessos_qr").select("id", { count: "exact", head: true }).eq("motorista_id", m.id).gte("criado_em", desde);
    if (!count) continue;
    const ok = await avisarUsuario(m.usuario_id as string, {
      chave: `resumo_motorista:${m.id}:${semana}`,
      assunto: "seu QR na última semana",
      texto: `Seu QR (${m.codigo}) teve ${count} ${count === 1 ? "acesso" : "acessos"} na última semana. Veja os detalhes no seu painel.`,
      caminho: "/motorista",
    });
    if (ok) n++;
  }
  return n;
}

/** Roda todos os lembretes do dia. Cada um é independente: se um falhar, os outros seguem. */
/** Véspera dos compromissos que o profissional anotou na própria agenda: um aviso por pessoa com tudo do dia. */
async function lembrarAgenda(amanha: string) {
  const porPessoa = new Map<string, Awaited<ReturnType<typeof agendaDoDia>>>();
  for (const i of await agendaDoDia(amanha)) porPessoa.set(i.usuario_id, [...(porPessoa.get(i.usuario_id) ?? []), i]);
  let n = 0;
  for (const [usuario, itens] of porPessoa) {
    const ok = await avisarUsuario(usuario, {
      chave: `agenda:${usuario}:${amanha}`,
      assunto: itens.length === 1 ? "você tem um serviço amanhã" : `você tem ${itens.length} serviços amanhã`,
      texto: textoLembreteAgenda(itens),
      caminho: "/conta",
    });
    if (ok) n++;
  }
  return n;
}

export async function rodarLembretes(agora = new Date()) {
  if (!db() || !avisosAtivos()) return { motivo: "avisos desligados (falta e-mail ou WhatsApp)" };
  const hoje = hojeBrasilia(agora);
  const tarefas: [string, () => Promise<number>][] = [
    ["vespera", () => vespera(somarDias(hoje, 1))],
    ["agenda", () => lembrarAgenda(somarDias(hoje, 1))],
    ["compareceu", () => compareceu(somarDias(hoje, -1))],
    ["chamar_de_novo", () => chamarDeNovo(somarDias(hoje, -DIAS_CHAMAR_DE_NOVO))],
    ["avaliar", avaliarDeNovo],
    ["destaque", destaqueAcabando],
    ["atualizar", () => atualizarAnuncio(hoje.slice(0, 7))],
  ];
  // Segunda-feira (no horário de Brasília): resumo semanal.
  if (ehSegunda(hoje)) tarefas.push(["resumo", () => resumoSemanal(semanaDoAno(hoje))]);
  const resultado: Record<string, number | string> = {};
  for (const [nome, fazer] of tarefas) {
    try {
      resultado[nome] = await fazer();
    } catch (e) {
      console.error(`[lembretes ${nome}]`, e);
      resultado[nome] = "falhou";
    }
  }
  return resultado;
}
