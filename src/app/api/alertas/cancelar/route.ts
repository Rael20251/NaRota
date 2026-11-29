import { NextResponse, type NextRequest } from "next/server";
import { cancelarAlerta } from "@/lib/alertas";
import { falhaInterna } from "@/lib/api";

/** Cancela pelo token do e-mail. É um POST (botão), para leitores de link não cancelarem sozinhos. */
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const token = String(form?.get("token") ?? "");
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return NextResponse.redirect(new URL("/alertas/cancelar?erro=1", req.url), { status: 303 });
  try {
    await cancelarAlerta(token);
    return NextResponse.redirect(new URL("/alertas/cancelar?ok=1", req.url), { status: 303 });
  } catch (e) {
    return falhaInterna("alertas/cancelar", e);
  }
}
