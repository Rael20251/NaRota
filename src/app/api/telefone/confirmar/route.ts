import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { chaveIp, dentroDoLimite } from "@/lib/antispam";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { normalizarTelefone } from "@/lib/repo";
import { conferirCodigo, whatsappAtivo } from "@/lib/whatsapp";

const Esquema = z.object({ telefone: z.string().max(30), codigo: z.string().max(12) });

const mensagens = {
  errado: "Código errado. Confira e tente de novo.",
  expirado: "Esse código venceu. Peça um novo.",
  tentativas: "Muitas tentativas. Peça um novo código.",
};

export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (!whatsappAtivo()) return NextResponse.json({ erro: "A confirmação por código ainda não está ligada." }, { status: 503 });
  const telefone = normalizarTelefone(c.dados.telefone);
  if (!telefone) return NextResponse.json({ erro: "Confira o número do WhatsApp com DDD." }, { status: 400 });
  if (!(await dentroDoLimite(`confirmar:${chaveIp(req)}`, 20, 60))) return NextResponse.json({ erro: "Muitas tentativas. Espere um pouco." }, { status: 429 });
  try {
    const r = await conferirCodigo(telefone, c.dados.codigo);
    if (r !== "ok") return NextResponse.json({ erro: mensagens[r] }, { status: 400 });
    return NextResponse.json({ confirmado: true });
  } catch (e) {
    return falhaInterna("confirmar", e);
  }
}
