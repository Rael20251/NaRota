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
import { categorias, nomeRegiao, regioes } from "@/lib/dados";
import { descreverQuando, hojeEmBrasilia, somarDias } from "@/lib/quando";
import { normalizarTelefone, publicarVaga } from "@/lib/repo";
import { conferirTexto, mensagemProibida } from "@/lib/regras";
import { telefoneConfirmado, whatsappAtivo } from "@/lib/whatsapp";

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null);
const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().default(null);

const Esquema = z.object({
  quem: z.string().trim().min(2).max(80),
  telefone: z.string().max(30),
  aceite: z.literal(true),
  titulo: z.string().trim().min(3).max(80),
  categoria: z.enum(categorias.map((c) => c.slug) as [string, ...string[]]),
  regiao: z.enum(regioes.map((r) => r.slug) as [string, ...string[]]),
  // Texto livre antigo; agora o servidor monta a partir da data e do horário.
  quando: z.string().trim().max(80).optional(),
  tipo: z.enum(["diaria", "freelancer", "temporaria", "fixa"]).default("diaria"),
  dataInicio: data,
  dataFim: data,
  horaInicio: hora,
  horaFim: hora,
  dataFlexivel: z.boolean().default(false),
  horarioACombinar: z.boolean().default(false),
  detalheHorario: z.string().trim().max(40).default(""),
  valor: z.number().int().min(0).max(100000).nullable(),
  unidade: z.string().max(30),
  descricao: z.string().trim().min(10).max(1200),
  requisitos: z.string().trim().max(500).default(""),
  site: z.string().optional(),
}).superRefine((v, ctx) => {
  const hoje = hojeEmBrasilia();
  if (!v.dataFlexivel) {
    if (!v.dataInicio) ctx.addIssue({ code: "custom", path: ["dataInicio"], message: "Escolha a data ou marque data flexível." });
    else if (v.dataInicio < hoje) ctx.addIssue({ code: "custom", path: ["dataInicio"], message: "A data já passou." });
    else if (v.dataInicio > somarDias(hoje, 366)) ctx.addIssue({ code: "custom", path: ["dataInicio"], message: "Data muito distante." });
    if (v.dataFim && v.dataInicio && v.dataFim < v.dataInicio) ctx.addIssue({ code: "custom", path: ["dataFim"], message: "A data final é antes da inicial." });
  }
  if (!v.horarioACombinar && !v.horaInicio) ctx.addIssue({ code: "custom", path: ["horaInicio"], message: "Informe a hora de início ou marque horário a combinar." });
});

/**
 * Publicação de diária ou vaga. Entra "em revisão" e aparece em /procuro-trabalho depois de aprovada.
 * Com o login ligado, exige conta e vale o limite do plano grátis (1 vaga aberta por vez).
 */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const fora = await barrarForaDaArea(req, "vaga");
  if (fora) return fora;
  if (caiuNaIsca(c.dados)) return NextResponse.json({ id: "demo" }, { status: 201 });
  // Mesmas palavras proibidas dos anúncios (ex.: vigilante, botox).
  const proibidas = conferirTexto(c.dados.titulo, c.dados.descricao, c.dados.requisitos).proibidas;
  if (proibidas.length) return NextResponse.json({ erro: mensagemProibida(proibidas).replace("Seu anúncio", "Sua vaga") }, { status: 400 });
  const telefone = normalizarTelefone(c.dados.telefone);
  if (!telefone) return NextResponse.json({ erro: "Confira o número do WhatsApp com DDD." }, { status: 400 });
  if (whatsappAtivo() && !(await telefoneConfirmado(telefone))) {
    return NextResponse.json({ erro: "Confirme seu WhatsApp com o código antes de publicar." }, { status: 403 });
  }
  const { aceite: _aceite, site: _site, dataInicio, dataFim, horaInicio, horaFim, dataFlexivel, horarioACombinar, detalheHorario, ...resto } = c.dados;
  const agenda = { dataInicio, dataFim, horaInicio, horaFim, dataFlexivel, horarioACombinar, detalhe: detalheHorario };
  const quando = descreverQuando(agenda);
  try {
    let usuarioId: string | undefined;
    if (authAtiva()) {
      const a = await exigirConta(req);
      if (a.erro) return a.erro;
      usuarioId = a.conta.id;
      if (!(await dentroDoLimite(`vaga:${usuarioId}`, 5, 60 * 24))) {
        return NextResponse.json({ erro: "Muitas vagas hoje. Tente de novo amanhã." }, { status: 429 });
      }
      await salvarConta(usuarioId, {
        telefone, // o número que acabou de ser conferido acima
        contratanteNome: a.conta.contratanteNome ?? resto.quem,
        aceitouTermos: true,
      });
    } else if (!(await dentroDoLimite(chaveIp(req), 5, 60))) {
      return NextResponse.json({ erro: "Muitas vagas deste aparelho. Tente mais tarde." }, { status: 429 });
    }
    const r = await publicarVaga({ ...resto, quando, agenda, telefone, usuarioId, motorista: req.cookies.get(COOKIE_ORIGEM)?.value });
    if (r && r.id !== "demo") after(() => registrarAceite(req.headers, { contexto: "vaga", usuarioId, telefone }));
    if (r && r.id !== "demo") after(() => avisarEquipe("nova vaga", [`${resto.quem} · ${nomeRegiao(resto.regiao)}`, resto.titulo]));
    return NextResponse.json(r, { status: 201 });
  } catch (e) {
    return responderErro("vagas", e);
  }
}
