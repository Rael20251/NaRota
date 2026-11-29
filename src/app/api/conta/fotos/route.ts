import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { chaveIp, dentroDoLimite } from "@/lib/antispam";
import { exigirConta, lerCorpo, responderErro } from "@/lib/api";
import { avisarEquipe } from "@/lib/avisar";
import { adicionarFoto, apagarFoto } from "@/lib/contas";
import { MAX_BYTES_FOTO, tipoDaImagem } from "@/lib/fotos";

/** Envia uma foto dos trabalhos (o navegador já reduz para JPEG). Fica pendente até a moderação. */
export async function POST(req: NextRequest) {
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  if (!(await dentroDoLimite(`fotos:${a.conta.id}:${chaveIp(req)}`, 20, 60))) {
    return NextResponse.json({ erro: "Muitas fotos seguidas. Espere um pouco." }, { status: 429 });
  }
  const form = await req.formData().catch(() => null);
  const arquivo = form?.get("foto");
  if (!(arquivo instanceof Blob) || !arquivo.size) return NextResponse.json({ erro: "Escolha uma foto." }, { status: 400 });
  if (arquivo.size > MAX_BYTES_FOTO) return NextResponse.json({ erro: "Foto muito grande. Tente outra." }, { status: 413 });
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  const tipo = tipoDaImagem(bytes);
  if (!tipo) return NextResponse.json({ erro: "Use uma foto em JPG." }, { status: 415 });
  try {
    const r = await adicionarFoto(a.conta.id, bytes, tipo);
    await avisarEquipe("foto nova para revisar", [`${a.conta.nome} enviou uma foto dos trabalhos.`]);
    return NextResponse.json(r, { status: 201 });
  } catch (e) {
    return responderErro("fotos", e);
  }
}

const Apagar = z.object({ id: z.string().min(1).max(64) });

export async function DELETE(req: NextRequest) {
  const c = await lerCorpo(req, Apagar);
  if (c.erro) return c.erro;
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  try {
    const ok = await apagarFoto(a.conta.id, c.dados.id);
    return ok ? NextResponse.json({ ok }) : NextResponse.json({ erro: "Foto não encontrada." }, { status: 404 });
  } catch (e) {
    return responderErro("apagar foto", e);
  }
}
