import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { exigirConta, lerCorpo, responderErro } from "@/lib/api";
import { regioes } from "@/lib/dados";
import { salvarConta } from "@/lib/contas";
import { normalizarTelefone } from "@/lib/repo";

const Esquema = z.object({
  nome: z.string().trim().min(2).max(60),
  telefone: z.string().max(30).default(""),
  regiao: z.enum(regioes.map((r) => r.slug) as [string, ...string[]]).nullable().default(null),
  contratanteNome: z.string().trim().max(80).default(""),
  contratanteTipo: z.enum(["pessoa", "empresa"]).nullable().default(null),
});

/** Salva "Meus dados" e o perfil de contratante. */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  const telefone = c.dados.telefone.trim() ? normalizarTelefone(c.dados.telefone) : null;
  if (c.dados.telefone.trim() && !telefone) return NextResponse.json({ erro: "Confira o número do WhatsApp com DDD." }, { status: 400 });
  try {
    await salvarConta(a.conta.id, { ...c.dados, telefone });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return responderErro("conta", e);
  }
}
