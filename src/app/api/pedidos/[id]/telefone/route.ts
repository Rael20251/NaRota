import { after, NextResponse, type NextRequest } from "next/server";
import { registrarAceite } from "@/lib/aceites";
import { z } from "zod";
import { barrarForaDaArea } from "@/lib/area";
import { chaveIp, dentroDoLimite } from "@/lib/antispam";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { guardarTelefoneDoClique, normalizarTelefone } from "@/lib/repo";
import { whatsappAtivo } from "@/lib/whatsapp";

const Esquema = z.object({ telefone: z.string().max(30), aceite: z.literal(true) });

/** Quem clicou deixa o número para receber o "Fechou?" pelo WhatsApp. Opcional e com consentimento. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const fora = await barrarForaDaArea(req, "lembrete");
  if (fora) return fora;
  if (!whatsappAtivo()) return NextResponse.json({ erro: "Os lembretes pelo WhatsApp ainda não estão ligados." }, { status: 503 });
  const telefone = normalizarTelefone(c.dados.telefone);
  if (!telefone) return NextResponse.json({ erro: "Confira o número do WhatsApp com DDD." }, { status: 400 });
  if (!(await dentroDoLimite(`lembrete:${chaveIp(req)}`, 20, 60))) return NextResponse.json({ erro: "Muitos pedidos seguidos. Espere um pouco." }, { status: 429 });
  try {
    if (!(await guardarTelefoneDoClique((await params).id, telefone))) return NextResponse.json({ erro: "Contato não encontrado." }, { status: 404 });
    after(() => registrarAceite(req.headers, { contexto: "contato", telefone }));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return falhaInterna("lembrete", e);
  }
}
