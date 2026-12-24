import { after, NextResponse, type NextRequest } from "next/server";
import { notificarAlertas } from "@/lib/alertas";
import { avisarAnuncioAprovado, avisarEdicaoRevisada, avisarVagaNova } from "@/lib/lembretes";
import { vincularIndicacoes } from "@/lib/indicarProfissional";
import { marcarFundador } from "@/lib/fundadores";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { entregarPedidosParados } from "@/lib/concierge";
import { recusarComMotivo } from "@/lib/moderacao";
import { ErroCodigo, moderar } from "@/lib/repo";
import { bloqueioAdmin } from "@/lib/adminServidor";
import { faltaParaAprovar } from "@/lib/habilitacoes";

// Protegida pela senha do /admin no middleware e conferida de novo aqui.
const Esquema = z.object({
  tipo: z.enum(["perfil", "edicao", "vaga", "avaliacao", "denuncia", "motorista", "foto"]),
  id: z.string().uuid(),
  aprovar: z.boolean(),
  codigo: z.string().trim().max(12).optional(),
  versao: z.string().uuid().optional(),
  /** Por que foi recusado: vai por e-mail e aparece em Minha conta. */
  motivo: z.string().trim().min(3).max(300).optional(),
  podeCorrigir: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const bloqueio = bloqueioAdmin(req);
  if (bloqueio) return bloqueio;
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  try {
    // Registro no conselho, antecedentes e identidade (cuidador e babá) antes de aprovar um anúncio.
    if ((c.dados.tipo === "perfil" || c.dados.tipo === "edicao") && c.dados.aprovar) {
      const falta = await faltaParaAprovar(c.dados.id, c.dados.tipo === "edicao");
      if (falta) return NextResponse.json({ erro: falta }, { status: 400 });
    }
    await moderar(c.dados.tipo, c.dados.id, c.dados.aprovar, c.dados.tipo === "motorista" ? c.dados.codigo || undefined : undefined, c.dados.versao);
    // Aprovado: avisa quem tinha alerta compatível (depois de responder ao painel).
    const { tipo, id, aprovar } = c.dados;
    if (aprovar && (tipo === "perfil" || tipo === "vaga")) after(() => notificarAlertas(tipo, id));
    // Edição aprovada pode ter cidade ou profissão nova: vale para os alertas também (quem já foi avisado não recebe de novo).
    if (tipo === "edicao") {
      if (aprovar) after(() => notificarAlertas("perfil", id));
      if (aprovar || !c.dados.motivo) after(() => avisarEdicaoRevisada(id, c.dados.versao!, aprovar));
    }
    const { motivo, podeCorrigir } = c.dados;
    if (!aprovar && motivo && (tipo === "perfil" || tipo === "edicao" || tipo === "vaga"))
      after(() => recusarComMotivo(tipo, id, motivo, podeCorrigir).catch((e) => console.error("[recusar com motivo]", e)));
    // E avisa o dono do anúncio, ou os profissionais da região quando é vaga.
    // Os primeiros de cada profissão na cidade viram "Fundadores" (selo + 30 dias de destaque), antes do aviso.
    if (aprovar && tipo === "perfil")
      after(async () => {
        const fundador = await marcarFundador(id).catch((e) => (console.error("[fundador]", e), false));
        await avisarAnuncioAprovado(id, fundador);
      });
    // Pedidos de orçamento que esperavam alguém dessa profissão na região chegam a ele agora.
    if (aprovar && (tipo === "perfil" || tipo === "edicao")) after(() => entregarPedidosParados(id).catch((e) => console.error("[pedidos parados]", e)));
    // E as indicações que esse profissional recebeu passam a aparecer no perfil.
    if (aprovar && tipo === "perfil") after(() => vincularIndicacoes(id).catch((e) => console.error("[vincular indicações]", e)));
    if (aprovar && tipo === "vaga") after(() => avisarVagaNova(id));
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof ErroCodigo) return NextResponse.json({ erro: e.message }, { status: 400 });
    return falhaInterna("moderar", e);
  }
}
