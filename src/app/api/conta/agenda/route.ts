import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { exigirConta, lerCorpo, responderErro } from "@/lib/api";
import { apagarItemAgenda, criarItemAgenda } from "@/lib/agenda";

const texto = (max: number) =>
  z.string().trim().max(max).nullable().optional().transform((v) => (v ? v : null));

const Novo = z.object({
  dia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  turno: z.enum(["manha", "tarde", "noite"]),
  hora: z.string().regex(/^[0-2]\d:[0-5]\d$/).nullable().optional().transform((v) => v ?? null),
  cliente: texto(60),
  local: texto(80),
  observacao: texto(300),
});

/** Anota um compromisso na agenda do profissional. */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Novo);
  if (c.erro) return c.erro;
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  try {
    const item = await criarItemAgenda(a.conta.id, c.dados);
    return NextResponse.json({ item: item ?? { id: `demo-${Date.now()}`, ...c.dados } });
  } catch (e) {
    return responderErro("agenda", e);
  }
}

/** Apaga um compromisso (só o dono). */
export async function DELETE(req: NextRequest) {
  const c = await lerCorpo(req, z.object({ id: z.string().uuid() }));
  if (c.erro) return c.erro;
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  try {
    const ok = await apagarItemAgenda(a.conta.id, c.dados.id);
    return ok ? NextResponse.json({ ok }) : NextResponse.json({ erro: "Compromisso não encontrado." }, { status: 404 });
  } catch (e) {
    return responderErro("agenda apagar", e);
  }
}
