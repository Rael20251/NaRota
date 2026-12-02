import { after, NextResponse, type NextRequest } from "next/server";
import { registrarAceite } from "@/lib/aceites";
import { z } from "zod";
import { lerCorpo, responderErro } from "@/lib/api";
import { caiuNaIsca, chaveIp, dentroDoLimite } from "@/lib/antispam";
import { authAtiva } from "@/lib/auth";
import { avisarEquipe } from "@/lib/avisar";
import { pedirMotoristaSemConta } from "@/lib/contas";
import { regioes } from "@/lib/dados";
import { normalizarTelefone } from "@/lib/repo";

const Esquema = z.object({
  nome: z.string().trim().min(2).max(60),
  telefone: z.string().max(30),
  aplicativo: z.string().trim().min(2).max(40),
  carro: z.string().trim().min(2).max(60),
  regiao: z.enum(regioes.map((r) => r.slug) as [string, ...string[]]).nullable().default(null),
  aceite: z.literal(true),
  site: z.string().optional(),
});

/** "Quero ser motorista parceiro" sem conta. Com o login ligado, o pedido é feito em Minha conta. */
export async function POST(req: NextRequest) {
  if (authAtiva()) return NextResponse.json({ erro: "Entre na sua conta para pedir." }, { status: 401 });
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (caiuNaIsca(c.dados)) return NextResponse.json({ codigo: "DEMO", status: "pendente" }, { status: 201 });
  const telefone = normalizarTelefone(c.dados.telefone);
  if (!telefone) return NextResponse.json({ erro: "Confira o número do WhatsApp com DDD." }, { status: 400 });
  if (!(await dentroDoLimite(`motorista:${chaveIp(req)}`, 3, 60))) {
    return NextResponse.json({ erro: "Muitos pedidos deste aparelho. Tente mais tarde." }, { status: 429 });
  }
  try {
    const { aceite: _a, site: _s, ...resto } = c.dados;
    const m = await pedirMotoristaSemConta({ ...resto, telefone });
    if (m.codigo !== "DEMO") after(() => registrarAceite(req.headers, { contexto: "motorista", telefone }));
    if (m.novo && m.codigo !== "DEMO") {
      after(() => avisarEquipe("novo motorista parceiro", [`${resto.nome} (${m.codigo})`, `${resto.aplicativo} · ${resto.carro}`, `WhatsApp ${telefone}`]));
    }
    return NextResponse.json({ codigo: m.codigo, status: m.status }, { status: 201 });
  } catch (e) {
    return responderErro("motoristas", e);
  }
}
