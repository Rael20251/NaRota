import { NextResponse, type NextRequest } from "next/server";
import { chaveIp, dentroDoLimite } from "@/lib/antispam";
import { exigirConta, responderErro } from "@/lib/api";
import { avisarEquipe } from "@/lib/avisar";
import { MAX_BYTES_DOCUMENTO, tipoDaImagem } from "@/lib/fotos";
import { enviarIdentidade } from "@/lib/identidade";

/** Verificação nível 2: recebe a foto do documento e a selfie (o navegador já reduz para JPEG). */
export async function POST(req: NextRequest) {
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  if (!(await dentroDoLimite(`identidade:${a.conta.id}:${chaveIp(req)}`, 5, 60))) {
    return NextResponse.json({ erro: "Muitas tentativas seguidas. Espere um pouco." }, { status: 429 });
  }
  const form = await req.formData().catch(() => null);
  const imagens = [];
  for (const campo of ["documento", "selfie"] as const) {
    const arquivo = form?.get(campo);
    const nome = campo === "documento" ? "a foto do documento" : "a selfie";
    if (!(arquivo instanceof Blob) || !arquivo.size) return NextResponse.json({ erro: `Falta ${nome}.` }, { status: 400 });
    if (arquivo.size > MAX_BYTES_DOCUMENTO) return NextResponse.json({ erro: `${nome[0].toUpperCase()}${nome.slice(1)} ficou grande demais. Tente outra.` }, { status: 413 });
    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    const tipo = tipoDaImagem(bytes);
    if (!tipo) return NextResponse.json({ erro: "Use fotos em JPG." }, { status: 415 });
    imagens.push({ bytes, tipo });
  }
  try {
    const r = await enviarIdentidade(a.conta.id, imagens[0], imagens[1]);
    await avisarEquipe("documento para conferir (nível 2)", [`${a.conta.nome} mandou documento e selfie. Confira no /admin.`]);
    return NextResponse.json(r, { status: 201 });
  } catch (e) {
    return responderErro("identidade", e);
  }
}
