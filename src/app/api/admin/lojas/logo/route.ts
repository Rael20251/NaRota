import { NextResponse, type NextRequest } from "next/server";
import { bloqueioAdmin } from "@/lib/adminServidor";
import { responderErro } from "@/lib/api";
import { tipoDaImagem } from "@/lib/fotos";
import { trocarLogoLoja } from "@/lib/lojasBanco";
import { db } from "@/lib/repo";

/** Recebe o logo de uma loja (o navegador já reduz para JPEG). */
export async function POST(req: NextRequest) {
  const bloqueio = bloqueioAdmin(req);
  if (bloqueio) return bloqueio;
  const form = await req.formData().catch(() => null);
  const arquivo = form?.get("logo");
  const id = form?.get("id");
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) || !(arquivo instanceof Blob) || !arquivo.size) return NextResponse.json({ erro: "Escolha uma imagem." }, { status: 400 });
  if (arquivo.size > 500 * 1024) return NextResponse.json({ erro: "Imagem muito grande. Tente outra." }, { status: 413 });
  if (!db()) return NextResponse.json({ erro: "Demonstração: nada é salvo." }, { status: 503 });
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  const tipo = tipoDaImagem(bytes);
  if (!tipo) return NextResponse.json({ erro: "Use uma imagem em JPG." }, { status: 415 });
  try {
    return NextResponse.json({ logo: await trocarLogoLoja(id, bytes, tipo) });
  } catch (e) {
    return responderErro("logo da loja", e);
  }
}
