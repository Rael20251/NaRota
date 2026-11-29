import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { chaveIp, dentroDoLimite } from "@/lib/antispam";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { normalizarTelefone } from "@/lib/repo";
import { enviarCodigo, telefoneConfirmado, whatsappAtivo } from "@/lib/whatsapp";

const Esquema = z.object({ telefone: z.string().max(30) });

/** Manda o código de 6 dígitos para o WhatsApp informado. */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (!whatsappAtivo()) return NextResponse.json({ erro: "A confirmação por código ainda não está ligada." }, { status: 503 });
  const telefone = normalizarTelefone(c.dados.telefone);
  if (!telefone) return NextResponse.json({ erro: "Confira o número do WhatsApp com DDD." }, { status: 400 });
  try {
    if (await telefoneConfirmado(telefone)) return NextResponse.json({ confirmado: true });
    if (!(await dentroDoLimite(`codigo-ip:${chaveIp(req)}`, 10, 60)) || !(await dentroDoLimite(`codigo:${telefone}`, 3, 15))) {
      return NextResponse.json({ erro: "Muitos códigos pedidos. Espere 15 minutos e tente de novo." }, { status: 429 });
    }
    await enviarCodigo(telefone);
    return NextResponse.json({ enviado: true });
  } catch (e) {
    return falhaInterna("codigo", e);
  }
}
