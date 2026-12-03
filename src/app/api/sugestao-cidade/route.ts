import { after, NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { caiuNaIsca, chaveIp, dentroDoLimite } from "@/lib/antispam";
import { guardarSugestao, idDaContaLogada, UFS_BRASIL } from "@/lib/area";
import { avisarEquipe } from "@/lib/avisar";

const Esquema = z.object({
  cidade: z.string().trim().min(2, "Escreva a sua cidade.").max(60),
  uf: z.enum(UFS_BRASIL),
  nome: z.string().trim().max(60).optional(),
  contato: z.string().trim().max(80).optional(),
  recado: z.string().trim().max(400).optional(),
  site: z.string().optional(),
});

/** "Sugira sua cidade": quem é de fora do DF e Entorno pede o NaRota na cidade dela. */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (caiuNaIsca(c.dados)) return NextResponse.json({ ok: true }, { status: 201 });
  if (!(await dentroDoLimite(`sugestao:${chaveIp(req)}`, 3, 24 * 60))) {
    return NextResponse.json({ erro: "Já recebemos a sua sugestão. Obrigado!" }, { status: 429 });
  }
  const { site: _site, ...s } = c.dados;
  try {
    await guardarSugestao(s, await idDaContaLogada());
    after(() => avisarEquipe("sugestão de cidade", [`${s.cidade} / ${s.uf}${s.nome ? ` · ${s.nome}` : ""}`, s.recado ? `"${s.recado}"` : "Veja no /admin, aba Fora da área."]));
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    return falhaInterna("sugestão de cidade", e);
  }
}
