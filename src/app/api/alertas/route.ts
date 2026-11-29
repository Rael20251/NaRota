import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { alertasDisponiveis, criarAlerta } from "@/lib/alertas";
import { caiuNaIsca, chaveIp, dentroDoLimite } from "@/lib/antispam";
import { categorias, dias, regioes } from "@/lib/dados";

const slug = (lista: { slug: string }[]) => z.enum(lista.map((x) => x.slug) as [string, ...string[]]).nullable().optional();

const Esquema = z.object({
  tipo: z.enum(["perfil", "vaga"]),
  categoria: slug(categorias),
  regiao: slug(regioes),
  dia: slug(dias),
  tipoVaga: z.enum(["diaria", "freelancer", "temporaria", "fixa"]).nullable().optional(),
  termo: z.string().trim().max(60).nullable().optional(),
  email: z.string().trim().toLowerCase().email().max(120),
  consentimento: z.literal(true),
  site: z.string().optional(),
});

/** Cria um alerta de busca. Só com consentimento explícito; cancelamento pelo link de cada e-mail. */
export async function POST(req: NextRequest) {
  if (!alertasDisponiveis()) return NextResponse.json({ erro: "Os alertas ainda não estão disponíveis." }, { status: 503 });
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (caiuNaIsca(c.dados)) return NextResponse.json({ ok: true }, { status: 201 });
  if (!(await dentroDoLimite(`alerta:${chaveIp(req)}`, 10, 60))) {
    return NextResponse.json({ erro: "Muitos alertas deste aparelho. Tente mais tarde." }, { status: 429 });
  }
  try {
    const { email, consentimento: _c, site: _s, ...criterios } = c.dados;
    const r = await criarAlerta(criterios, email);
    return r.ok ? NextResponse.json({ ok: true }, { status: 201 }) : NextResponse.json({ erro: r.erro }, { status: 409 });
  } catch (e) {
    return falhaInterna("alertas", e);
  }
}
