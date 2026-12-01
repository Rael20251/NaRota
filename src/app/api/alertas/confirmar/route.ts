import { NextResponse, type NextRequest } from "next/server";
import { confirmarAlerta } from "@/lib/alertas";
import { falhaInterna } from "@/lib/api";

/** Confirma pelo token do e-mail. É um POST (botão), para leitores de link não confirmarem sozinhos. */
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const token = String(form?.get("token") ?? "");
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return NextResponse.redirect(new URL("/alertas/confirmar?erro=1", req.url), { status: 303 });
  try {
    await confirmarAlerta(token);
    return NextResponse.redirect(new URL("/alertas/confirmar?ok=1", req.url), { status: 303 });
  } catch (e) {
    return falhaInterna("alertas/confirmar", e);
  }
}
