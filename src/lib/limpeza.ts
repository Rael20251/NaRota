import "server-only";
import { db } from "./repo";

/** Arquivos mais novos que isso ficam (podem estar no meio do envio). */
const MARGEM_MS = 6 * 60 * 60 * 1000;

/**
 * Fotos órfãs no bucket público "fotos": arquivos sem linha em perfil_fotos, ou de foto recusada.
 * Aparecem quando um anúncio some por outro caminho (moderação, banco), quando o envio cai no meio
 * ou em fotos antigas recusadas antes da limpeza na hora. Roda uma vez por dia pelo cron.
 * Cada pasta do bucket é o id de um anúncio.
 */
export async function limparFotosOrfas(agora = Date.now()) {
  const s = db();
  if (!s) return 0;
  const bucket = s.storage.from("fotos");
  const pastas = await bucket.list("", { limit: 1000 });
  if (pastas.error) throw new Error(`listar fotos: ${pastas.error.message}`);
  let apagadas = 0;
  for (const pasta of pastas.data ?? []) {
    if (pasta.id) continue; // arquivo solto na raiz não é deste site; pastas vêm sem id
    const arquivos = await bucket.list(pasta.name, { limit: 1000 });
    if (arquivos.error || !arquivos.data?.length) continue;
    const caminhos = arquivos.data.filter((a) => a.id).map((a) => ({ caminho: `${pasta.name}/${a.name}`, criado: Date.parse(a.created_at ?? "") || agora }));
    const { data: linhas, error } = await s.from("perfil_fotos").select("caminho, status").in("caminho", caminhos.map((c) => c.caminho));
    if (error) throw new Error(`fotos do banco: ${error.message}`);
    const validas = new Set((linhas ?? []).filter((l) => l.status !== "recusada").map((l) => l.caminho as string));
    const apagar = caminhos.filter((c) => !validas.has(c.caminho) && agora - c.criado > MARGEM_MS).map((c) => c.caminho);
    if (!apagar.length) continue;
    const r = await bucket.remove(apagar);
    if (r.error) console.error("[limpeza fotos]", r.error.message);
    else apagadas += apagar.length;
  }
  return apagadas;
}
