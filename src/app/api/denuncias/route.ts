import { after, NextResponse, type NextRequest } from "next/server";
import { avisarEquipe } from "@/lib/avisar";
import { z } from "zod";
import { caiuNaIsca, chaveIp, dentroDoLimite } from "@/lib/antispam";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { enviarDenuncia } from "@/lib/repo";

const Esquema = z.object({
  site: z.string().optional(),
  alvoTipo: z.enum(["perfil", "oportunidade", "avaliacao", "outro"]),
  alvoId: z.string().max(64).optional(),
  motivo: z.string().min(2).max(80),
  detalhe: z.string().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (caiuNaIsca(c.dados)) return NextResponse.json({ ok: true }, { status: 201 });
  if (!(await dentroDoLimite(`denuncias:${chaveIp(req)}`, 5, 60))) return NextResponse.json({ erro: "Muitas denúncias deste aparelho. Tente mais tarde." }, { status: 429 });
  try {
    await enviarDenuncia(c.dados);
    after(() => avisarEquipe("nova denúncia", [c.dados.motivo, c.dados.detalhe ?? ""]));
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    return falhaInterna("denuncias", e);
  }
}
