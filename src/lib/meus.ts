/**
 * "Meus profissionais": favoritos e contatos guardados no próprio celular (sem precisar de conta).
 * Quem está logado também vê os contatos da conta, vindos do servidor.
 */
export type ContatoGuardado = { pedidoId: string; perfilId?: string; oportunidadeId?: string; titulo: string; em: string };

const FAVORITOS = "narota_favoritos";
const CONTATOS = "narota_contatos";

function ler<T>(chave: string): T[] {
  try {
    const v = JSON.parse(localStorage.getItem(chave) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function gravar(chave: string, v: unknown[]) {
  try {
    localStorage.setItem(chave, JSON.stringify(v));
  } catch {
    // Navegação anônima ou armazenamento cheio: segue sem guardar.
  }
}

export const favoritos = () => ler<string>(FAVORITOS).filter((x) => typeof x === "string");
export const ehFavorito = (id: string) => favoritos().includes(id);
export function alternarFavorito(id: string) {
  const atual = favoritos();
  const novo = atual.includes(id) ? atual.filter((x) => x !== id) : [id, ...atual].slice(0, 50);
  gravar(FAVORITOS, novo);
  return novo.includes(id);
}

export const contatosGuardados = () => ler<ContatoGuardado>(CONTATOS).filter((c) => c && typeof c.pedidoId === "string");
export function guardarContato(c: ContatoGuardado) {
  gravar(CONTATOS, [c, ...contatosGuardados().filter((x) => x.pedidoId !== c.pedidoId)].slice(0, 50));
}
