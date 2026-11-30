import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { exigirConta, lerCorpo, responderErro } from "@/lib/api";
import { regioes } from "@/lib/dados";
import { apagarConta, salvarConta } from "@/lib/contas";
import { clienteAuth, sessaoAtual } from "@/lib/auth";
import { normalizarTelefone } from "@/lib/repo";
import { MSG_CONFIRMAR_TELEFONE } from "@/lib/telefone";
import { telefoneConfirmado, whatsappAtivo } from "@/lib/whatsapp";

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
  // Número novo precisa do código do WhatsApp, como na hora de publicar. Sem isso, um anúncio aprovado
  // e com selo "Telefone confirmado" poderia passar a mostrar o número de outra pessoa.
  if (telefone && telefone !== a.conta.telefone && whatsappAtivo() && !(await telefoneConfirmado(telefone))) {
    return NextResponse.json({ erro: MSG_CONFIRMAR_TELEFONE, precisaCodigo: true }, { status: 403 });
  }
  try {
    await salvarConta(a.conta.id, { ...c.dados, telefone });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return responderErro("conta", e);
  }
}

const Apagar = z.object({ confirmacao: z.literal("APAGAR") });

/** Apaga a conta e tudo o que ela publicou. Pede que a pessoa digite APAGAR. */
export async function DELETE(req: NextRequest) {
  const c = await lerCorpo(req, Apagar);
  if (c.erro) return NextResponse.json({ erro: "Digite APAGAR para confirmar." }, { status: 400 });
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  const sessao = await sessaoAtual();
  try {
    await apagarConta(a.conta.id, sessao!.authId);
    await (await clienteAuth()).auth.signOut();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return responderErro("apagar conta", e);
  }
}
