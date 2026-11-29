import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { chaveIp, dentroDoLimite } from "@/lib/antispam";
import { authAtiva, caminhoSeguro, clienteAuth } from "@/lib/auth";

const Esquema = z.object({ email: z.string().trim().toLowerCase().email().max(120), proximo: z.string().max(200).optional() });

/** Manda o código de 6 números (e o link) para o e-mail. Cria a conta na primeira vez. */
export async function POST(req: NextRequest) {
  if (!authAtiva()) return NextResponse.json({ erro: "O login ainda não está ligado." }, { status: 503 });
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (!(await dentroDoLimite(chaveIp(req), 10, 60)) || !(await dentroDoLimite(`email:${c.dados.email}`, 5, 60))) {
    return NextResponse.json({ erro: "Muitas tentativas. Espere alguns minutos e tente de novo." }, { status: 429 });
  }
  try {
    const volta = `${req.nextUrl.origin}/auth/callback?proximo=${encodeURIComponent(caminhoSeguro(c.dados.proximo))}`;
    const { error } = await (await clienteAuth()).auth.signInWithOtp({
      email: c.dados.email,
      options: { shouldCreateUser: true, emailRedirectTo: volta },
    });
    if (error) {
      if (error.status === 429) return NextResponse.json({ erro: "Muitos e-mails enviados agora. Espere alguns minutos." }, { status: 429 });
      throw error;
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return falhaInterna("entrar/codigo", e);
  }
}
