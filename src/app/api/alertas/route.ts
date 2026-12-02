import { after, NextResponse, type NextRequest } from "next/server";
import { registrarAceite } from "@/lib/aceites";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { alertasDisponiveis, criarAlerta } from "@/lib/alertas";
import { caiuNaIsca, chaveIp, dentroDoLimite } from "@/lib/antispam";
import { sessaoAtual } from "@/lib/auth";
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
  const { email, consentimento: _c, site: _s, ...criterios } = c.dados;
  // O e-mail da conta logada já foi confirmado no login. Qualquer outro recebe antes um e-mail de confirmação,
  // e cada e-mail recebe no máximo 3 desses por dia (ninguém usa o site para encher a caixa de outra pessoa).
  const sessao = await sessaoAtual().catch(() => null);
  const confirmado = !!sessao?.email && sessao.email.toLowerCase() === email;
  if (!confirmado && !(await dentroDoLimite(`alerta-email:${email}`, 3, 24 * 60))) {
    return NextResponse.json({ erro: "Já mandamos confirmações demais para este e-mail hoje. Confira sua caixa de entrada." }, { status: 429 });
  }
  try {
    const r = await criarAlerta(criterios, email, confirmado);
    if (r.ok) after(() => registrarAceite(req.headers, { contexto: "alerta" }));
    return r.ok ? NextResponse.json({ ok: true, confirmar: r.confirmar }, { status: 201 }) : NextResponse.json({ erro: r.erro }, { status: 409 });
  } catch (e) {
    return falhaInterna("alertas", e);
  }
}
