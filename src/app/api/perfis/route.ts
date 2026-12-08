import { after, NextResponse, type NextRequest } from "next/server";
import { registrarAceite } from "@/lib/aceites";
import { z } from "zod";
import { barrarForaDaArea } from "@/lib/area";
import { COOKIE_ORIGEM } from "@/middleware";
import { exigirConta, lerCorpo, responderErro } from "@/lib/api";
import { caiuNaIsca, chaveIp, dentroDoLimite } from "@/lib/antispam";
import { authAtiva } from "@/lib/auth";
import { avisarEquipe } from "@/lib/avisar";
import { salvarConta } from "@/lib/contas";
import { categorias, dias, nomeCategoria, regioes, turnos } from "@/lib/dados";
import { documentoEmOutraConta, gravarIdentificacao, prepararIdentificacao } from "@/lib/identificacao";
import { normalizarTelefone, publicarPerfil } from "@/lib/repo";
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
  /** Opcional: MEI (CNPJ, aparece no perfil) ou CPF (só a equipe vê). Sem o campo, não muda nada. */
  identificacao: z.object({ tipo: z.enum(["mei", "cpf", "nenhum"]), numero: z.string().max(20).optional() }).optional(),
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
  if (caiuNaIsca(c.dados)) return NextResponse.json({ id: "demo" }, { status: 201 });
  const telefone = normalizarTelefone(c.dados.telefone);
  if (!telefone) return NextResponse.json({ erro: "Confira o número do WhatsApp com DDD." }, { status: 400 });
  if (whatsappAtivo() && !(await telefoneConfirmado(telefone))) {
    return NextResponse.json({ erro: "Confirme seu WhatsApp com o código antes de publicar." }, { status: 403 });
  }
  const { aceite: _aceite, site: _site, identificacao, ...resto } = c.dados;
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
    const r = await publicarPerfil({ ...resto, telefone, usuarioId, motorista: req.cookies.get(COOKIE_ORIGEM)?.value });
    if (r && r.id !== "demo") after(() => registrarAceite(req.headers, { contexto: "perfil", usuarioId, telefone }));
    if (!r) return NextResponse.json({ erro: "Esse anúncio não pode ser editado." }, { status: 404 });
    if (r.usuarioId && ident !== undefined) await gravarIdentificacao(r.usuarioId, ident);
    if (r.id !== "demo") {
      after(() =>
        avisarEquipe(resto.editarId ? "anúncio editado" : "novo anúncio", [`${resto.nome} · ${nomeCategoria(resto.categoria)}`, resto.titulo]),
      );
    }
    return NextResponse.json({ id: r.id }, { status: resto.editarId ? 200 : 201 });
  } catch (e) {
    return responderErro("perfis", e);
  }
}
