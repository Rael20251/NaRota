import { after, NextResponse, type NextRequest } from "next/server";
import { registrarAceite } from "@/lib/aceites";
import { z } from "zod";
import { barrarForaDaArea, localPrecisaConferir } from "@/lib/area";
import { COOKIE_ORIGEM } from "@/proxy";
import { exigirConta, lerCorpo, responderErro } from "@/lib/api";
import { caiuNaIsca, chaveIp, dentroDoLimite } from "@/lib/antispam";
import { authAtiva } from "@/lib/auth";
import { avisarEquipe } from "@/lib/avisar";
import { salvarConta } from "@/lib/contas";
import { categorias, dias, nomeCategoria, regioes, turnos } from "@/lib/dados";
import { documentoEmOutraConta, gravarIdentificacao, prepararIdentificacao } from "@/lib/identificacao";
import { gravarHabilitacao, trocaRegistro } from "@/lib/habilitacoes";
import { normalizarTelefone, publicarPerfil } from "@/lib/repo";
import { AVISO_LOCAL, CODIGO_CERTIDAO, conferirTexto, conselhosExigidos, mensagemProibida, REGISTRO_VALIDO, servicosForaDoAssistente, type Conselho } from "@/lib/regras";
import { telefoneConfirmado, whatsappAtivo } from "@/lib/whatsapp";

const preco = z.number().int().min(0).max(100000).nullable();

const Esquema = z.object({
  nome: z.string().trim().min(2).max(60),
  telefone: z.string().max(30),
  aceite: z.literal(true),
  tipo: z.enum(["servicos", "trabalho"]),
  categoria: z.enum(categorias.map((c) => c.slug) as [string, ...string[]]),
  titulo: z.string().trim().min(3).max(80),
  descricao: z.string().trim().min(10).max(1200),
  servicos: z.array(z.string().trim().min(1).max(40)).max(10),
  regioes: z.array(z.enum(regioes.map((r) => r.slug) as [string, ...string[]])).min(1).max(15),
  dias: z.array(z.enum(dias.map((d) => d.slug) as [string, ...string[]])).max(7),
  turnos: z.array(z.enum(turnos.map((t) => t.slug) as [string, ...string[]])).max(3).optional(),
  precoMin: preco,
  precoMax: preco,
  unidadePreco: z.string().max(30),
  geradoPorIa: z.boolean(),
  editarId: z.string().uuid().optional(),
  site: z.string().optional(),
  /** "gps": o aparelho confirmou que a pessoa está no DF ou no Entorno. "cidade": só escolheu a cidade na lista. */
  local: z.enum(["gps", "cidade"]).default("cidade"),
  /** Opcional: MEI (CNPJ, aparece no perfil) ou CPF (só a equipe vê). Sem o campo, não muda nada. */
  identificacao: z.object({ tipo: z.enum(["mei", "cpf", "nenhum"]), numero: z.string().max(20).optional() }).optional(),
  /** Declaração de ter 18 anos ou mais (obrigatória desde 08/12/2026). */
  maiorIdade: z.literal(true, { error: "Para anunciar é preciso ter 18 anos ou mais." }),
  /** Registro no conselho e certidões (regras em src/lib/regras.ts). */
  habilitacao: z
    .object({
      conselho: z.enum(["CRC", "CREF", "CRN", "CREFITO", "COREN"]).optional(),
      registro: z.string().trim().max(20).optional(),
      uf: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).optional(),
      assistenteMei: z.boolean().optional(),
      certidaoPf: z.string().trim().max(60).optional(),
      certidaoEstadual: z.string().trim().max(60).optional(),
    })
    .default({}),
});

/**
 * Cadastro (ou edição) do anúncio do profissional. Entra "em revisão" e só aparece na busca depois de aprovado no /admin.
 * Com o login ligado, exige conta e vale o limite do plano grátis (1 anúncio ativo).
 */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const fora = await barrarForaDaArea(req, "anuncio");
  if (fora) return fora;
  const conferirLocal = await localPrecisaConferir(req, c.dados.local === "gps");
  if (caiuNaIsca(c.dados)) return NextResponse.json({ id: "demo" }, { status: 201 });
  const telefone = normalizarTelefone(c.dados.telefone);
  if (!telefone) return NextResponse.json({ erro: "Confira o número do WhatsApp com DDD." }, { status: 400 });
  if (whatsappAtivo() && !(await telefoneConfirmado(telefone))) {
    return NextResponse.json({ erro: "Confirme seu WhatsApp com o código antes de publicar." }, { status: 403 });
  }
  const { aceite: _aceite, site: _site, maiorIdade: _maior, identificacao, habilitacao: h, local: _local, ...resto } = c.dados;
  // Regras por profissão: palavras proibidas, registro no conselho e quem só ajuda com MEI.
  const texto = conferirTexto(resto.titulo, resto.descricao, resto.servicos);
  if (texto.proibidas.length) return NextResponse.json({ erro: mensagemProibida(texto.proibidas) }, { status: 400 });
  const assistenteMei = resto.categoria === "contador" && h.assistenteMei === true;
  if (assistenteMei) {
    const fora = servicosForaDoAssistente(resto.servicos);
    if (fora.length) return NextResponse.json({ erro: `Sem registro no CRC, tire: ${fora.join(", ")}.` }, { status: 400 });
    resto.titulo = resto.titulo.replace(/^Contador/i, "Ajuda com MEI");
  }
  const exigidos = conselhosExigidos({ categoria: resto.categoria, servicos: resto.servicos, texto: `${resto.titulo} ${resto.descricao}`, assistenteMei });
  const registro = h.conselho && h.registro && REGISTRO_VALIDO.test(h.registro) && h.uf ? { conselho: h.conselho as Conselho, numero: h.registro, uf: h.uf } : undefined;
  if (exigidos && (!registro || !exigidos.includes(registro.conselho))) {
    return NextResponse.json({ erro: `Informe seu registro no ${exigidos.join(" ou ")} (número e estado).` }, { status: 400 });
  }
  const atencao = [...texto.atencao, ...(conferirLocal ? [AVISO_LOCAL] : [])];
  const certidao = (v?: string) => (v && CODIGO_CERTIDAO.test(v) ? v : undefined);
  try {
    // Confere o MEI/CPF antes de salvar o anúncio, para não salvar pela metade.
    const ident = await prepararIdentificacao(identificacao);
    let usuarioId: string | undefined;
    if (authAtiva()) {
      const a = await exigirConta(req);
      if (a.erro) return a.erro;
      usuarioId = a.conta.id;
      if (!(await dentroDoLimite(`perfil:${usuarioId}`, 10, 60 * 24))) {
        return NextResponse.json({ erro: "Muitas alterações hoje. Tente de novo amanhã." }, { status: 429 });
      }
      await salvarConta(usuarioId, { nome: resto.nome, telefone, aceitouTermos: true });
    } else if (!(await dentroDoLimite(chaveIp(req), 5, 60))) {
      return NextResponse.json({ erro: "Muitos cadastros deste aparelho. Tente mais tarde." }, { status: 429 });
    }
    await documentoEmOutraConta(usuarioId, ident);
    const tirarDoAr = resto.editarId ? await trocaRegistro(resto.editarId, exigidos ? registro : undefined) : false;
    const r = await publicarPerfil({ ...resto, tirarDoAr, telefone, usuarioId, motorista: req.cookies.get(COOKIE_ORIGEM)?.value });
    if (r && r.id !== "demo") after(() => registrarAceite(req.headers, { contexto: "perfil", usuarioId, telefone }));
    if (!r) return NextResponse.json({ erro: "Esse anúncio não pode ser editado." }, { status: 404 });
    if (r.usuarioId && ident !== undefined) await gravarIdentificacao(r.usuarioId, ident);
    if (r.id !== "demo")
      await gravarHabilitacao(r.id, {
        registro: exigidos ? registro : undefined,
        assistenteMei,
        certidaoPf: certidao(h.certidaoPf),
        certidaoEstadual: certidao(h.certidaoEstadual),
        atencao,
      });
    // Só preço, dias ou turnos: já está no ar, não há o que revisar.
    if (r.id !== "demo" && r.situacao !== "no_ar") {
      after(() =>
        avisarEquipe(resto.editarId ? "anúncio editado" : "novo anúncio", [
          `${resto.nome} · ${nomeCategoria(resto.categoria)}`,
          resto.titulo,
          ...(atencao.length ? [`Atenção: ${atencao.join(", ")}`] : []),
        ]),
      );
    }
    return NextResponse.json({ id: r.id, situacao: r.situacao }, { status: resto.editarId ? 200 : 201 });
  } catch (e) {
    return responderErro("perfis", e);
  }
}
