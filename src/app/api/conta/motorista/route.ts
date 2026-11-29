import { after, NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { exigirConta, lerCorpo, responderErro } from "@/lib/api";
import { avisarEquipe } from "@/lib/avisar";
import { regioes } from "@/lib/dados";
import { pedirMotorista } from "@/lib/contas";

const Esquema = z.object({
  aplicativo: z.string().trim().min(2).max(40),
  carro: z.string().trim().min(2).max(60),
  regiao: z.enum(regioes.map((r) => r.slug) as [string, ...string[]]).nullable().default(null),
});

/** Pedido para virar motorista parceiro (o WhatsApp da conta é obrigatório para o contato). */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  if (!a.conta.telefone) return NextResponse.json({ erro: "Salve seu WhatsApp em “Meus dados” antes de pedir." }, { status: 400 });
  try {
    const m = await pedirMotorista(a.conta, c.dados);
    if (m.status === "pendente") after(() => avisarEquipe("novo motorista parceiro", [`${a.conta.nome} (${m.codigo})`, `${c.dados.aplicativo} · ${c.dados.carro}`]));
    return NextResponse.json(m, { status: 201 });
  } catch (e) {
    return responderErro("motorista", e);
  }
}
