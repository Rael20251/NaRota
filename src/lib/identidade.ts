import "server-only";
import { avisarUsuario } from "./avisos";
import { ErroConta } from "./erros";
import { formatarCnpj, formatarCpf } from "./documento";
import { identificacoesDasContas } from "./identificacao";
import { db } from "./repo";

/**
 * Verificação nível 2 ("Identidade conferida"): a pessoa manda a foto de um documento e uma selfie,
 * a equipe confere no /admin e as imagens são apagadas logo depois da decisão.
 * Bucket privado "documentos": nada aqui tem link público.
 */
const BUCKET = "documentos";
/** Tempo de vida do link que o admin usa para ver as imagens. */
const LINK_SEGUNDOS = 10 * 60;

export type EstadoIdentidade = { status: "nenhuma" | "pendente" | "aprovada" | "recusada"; motivo: string | null };

export async function estadoIdentidade(usuarioId: string): Promise<EstadoIdentidade> {
  const s = db();
  if (!s) return { status: "nenhuma", motivo: null };
  const { data, error } = await s
    .from("verificacoes_identidade")
    .select("status, motivo")
    .eq("usuario_id", usuarioId)
    .order("criado_em", { ascending: false })
    .limit(5);
  if (error) throw new Error(`estadoIdentidade: ${error.message}`);
  const linhas = (data ?? []) as { status: EstadoIdentidade["status"]; motivo: string | null }[];
  // Uma aprovação vale para sempre, mesmo que depois a pessoa mande de novo.
  const aprovada = linhas.find((l) => l.status === "aprovada");
  if (aprovada) return { status: "aprovada", motivo: null };
  return linhas[0] ? { status: linhas[0].status, motivo: linhas[0].motivo } : { status: "nenhuma", motivo: null };
}

type Imagem = { bytes: Uint8Array; tipo: "image/jpeg" | "image/webp" };
const extensao = (t: Imagem["tipo"]) => (t === "image/webp" ? "webp" : "jpg");

export async function enviarIdentidade(usuarioId: string, doc: Imagem, selfie: Imagem) {
  const s = db();
  if (!s) return { ok: true };
  const atual = await estadoIdentidade(usuarioId);
  if (atual.status === "aprovada") throw new ErroConta("Sua identidade já foi conferida.", 409);
  if (atual.status === "pendente") throw new ErroConta("Já recebemos suas fotos. Aguarde a conferência.", 409);
  const base = `${usuarioId}/${crypto.randomUUID()}`;
  const caminhos = { doc: `${base}-doc.${extensao(doc.tipo)}`, selfie: `${base}-selfie.${extensao(selfie.tipo)}` };
  const subir = (caminho: string, i: Imagem) => s.storage.from(BUCKET).upload(caminho, i.bytes, { contentType: i.tipo, upsert: false });
  const [a, b] = await Promise.all([subir(caminhos.doc, doc), subir(caminhos.selfie, selfie)]);
  if (a.error || b.error) {
    await s.storage.from(BUCKET).remove([caminhos.doc, caminhos.selfie]);
    throw new Error(`upload identidade: ${(a.error ?? b.error)!.message}`);
  }
  const { error } = await s.from("verificacoes_identidade").insert({ usuario_id: usuarioId, doc_caminho: caminhos.doc, selfie_caminho: caminhos.selfie });
  if (error) {
    await s.storage.from(BUCKET).remove([caminhos.doc, caminhos.selfie]);
    // Dois envios ao mesmo tempo: o índice de "uma pendente por pessoa" barra o segundo.
    if (error.code === "23505") throw new ErroConta("Já recebemos suas fotos. Aguarde a conferência.", 409);
    throw new Error(`enviarIdentidade: ${error.message}`);
  }
  return { ok: true };
}

export type PedidoIdentidade = {
  id: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  criadoEm: string;
  docUrl: string | null;
  selfieUrl: string | null;
  /** CPF ou CNPJ que a pessoa informou, para conferir com o documento. */
  documento: string | null;
};

/** Fila do admin, com links assinados que valem poucos minutos. */
export async function filaIdentidade(): Promise<PedidoIdentidade[] | null> {
  const s = db();
  if (!s) return null;
  const { data, error } = await s
    .from("verificacoes_identidade")
    .select("id, usuario_id, criado_em, doc_caminho, selfie_caminho, usuarios(nome_publico, telefone, email)")
    .eq("status", "pendente")
    .order("criado_em")
    .limit(50);
  if (error) throw new Error(`filaIdentidade: ${error.message}`);
  type Linha = { id: string; usuario_id: string; criado_em: string; doc_caminho: string | null; selfie_caminho: string | null; usuarios: { nome_publico: string; telefone: string | null; email: string | null } | null };
  const linhas = (data ?? []) as unknown as Linha[];
  const caminhos = linhas.flatMap((l) => [l.doc_caminho, l.selfie_caminho]).filter((c): c is string => !!c);
  const links = new Map<string, string>();
  if (caminhos.length) {
    const { data: assinados } = await s.storage.from(BUCKET).createSignedUrls(caminhos, LINK_SEGUNDOS);
    for (const x of assinados ?? []) if (x.path && x.signedUrl) links.set(x.path, x.signedUrl);
  }
  const idents = await identificacoesDasContas(linhas.map((l) => l.usuario_id));
  const documento = (usuarioId: string) => {
    const i = idents.get(usuarioId);
    if (!i) return null;
    return i.tipo === "cpf" ? `CPF ${formatarCpf(i.cpf!)}` : `CNPJ ${formatarCnpj(i.cnpj!)}${i.razao_social ? ` (${i.razao_social})` : ""}`;
  };
  return linhas.map((l) => ({
    id: l.id,
    documento: documento(l.usuario_id),
    nome: l.usuarios?.nome_publico ?? "Sem nome",
    telefone: l.usuarios?.telefone ?? null,
    email: l.usuarios?.email ?? null,
    criadoEm: l.criado_em,
    docUrl: l.doc_caminho ? (links.get(l.doc_caminho) ?? null) : null,
    selfieUrl: l.selfie_caminho ? (links.get(l.selfie_caminho) ?? null) : null,
  }));
}

/** Aprova ou recusa, apaga as imagens e avisa a pessoa. Devolve false se o pedido não estava mais pendente. */
export async function decidirIdentidade(id: string, aprovar: boolean, motivo?: string) {
  const s = db();
  if (!s) return true;
  const { data, error } = await s.rpc("decidir_verificacao", { p_id: id, p_aprovar: aprovar, p_motivo: motivo ?? null });
  if (error) throw new Error(`decidirIdentidade: ${error.message}`);
  const linha = ((data ?? []) as { usuario_id: string; doc_caminho: string | null; selfie_caminho: string | null }[])[0];
  if (!linha) return false;
  const apagar = [linha.doc_caminho, linha.selfie_caminho].filter((c): c is string => !!c);
  if (apagar.length) {
    const r = await s.storage.from(BUCKET).remove(apagar);
    if (r.error) console.error("[identidade] imagens não apagadas:", r.error.message);
  }
  await avisarUsuario(
    linha.usuario_id,
    aprovar
      ? {
          chave: `identidade:${id}`,
          assunto: "sua identidade foi conferida",
          texto: "Pronto! Seu anúncio agora mostra o selo \"Identidade conferida\". As fotos que você mandou já foram apagadas.",
          caminho: "/conta",
        }
      : {
          chave: `identidade:${id}`,
          assunto: "não deu para conferir sua identidade",
          texto: `Não conseguimos conferir as fotos${motivo ? ` (${motivo})` : ""}. Elas já foram apagadas. Você pode mandar de novo pela sua conta.`,
          caminho: "/conta#identidade",
        },
  ).catch((e) => console.error("[identidade] aviso:", e));
  return true;
}

/** Ao apagar a conta: remove as imagens que ainda estiverem guardadas. */
export async function apagarImagensIdentidade(usuarioId: string) {
  const s = db();
  if (!s) return;
  const { data } = await s.from("verificacoes_identidade").select("doc_caminho, selfie_caminho").eq("usuario_id", usuarioId);
  const caminhos = (data ?? []).flatMap((l) => [l.doc_caminho as string | null, l.selfie_caminho as string | null]).filter((c): c is string => !!c);
  if (caminhos.length) await s.storage.from(BUCKET).remove(caminhos);
}
