import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { lerCorpo } from "@/lib/api";
import { chaveIp, dentroDoLimite } from "@/lib/antispam";
import { authAtiva, clienteAuth, criarContaNaEntrada } from "@/lib/auth";

const Esquema = z.object({ email: z.string().trim().toLowerCase().email().max(120), codigo: z.string().regex(/^\d{6,10}$/) });

/** Confere o código do e-mail e abre a sessão (cookies). */
export async function POST(req: NextRequest) {
  if (!authAtiva()) return NextResponse.json({ erro: "O login ainda não está ligado." }, { status: 503 });
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (!(await dentroDoLimite(`verificar:${c.dados.email}`, 8, 15)) || !(await dentroDoLimite(chaveIp(req), 30, 15))) {
    return NextResponse.json({ erro: "Muitas tentativas. Peça um código novo daqui a pouco." }, { status: 429 });
  }
  const auth = (await clienteAuth()).auth;
  const { error } = await auth.verifyOtp({ email: c.dados.email, token: c.dados.codigo, type: "email" });
  if (error) return NextResponse.json({ erro: "Código errado ou vencido. Confira ou peça outro." }, { status: 400 });
  await criarContaNaEntrada(auth);
  return NextResponse.json({ ok: true });
}
