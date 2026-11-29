/** POST em JSON para as rotas do próprio site. Devolve a resposta ou uma mensagem de erro em português. */
export async function enviar<T = unknown>(url: string, corpo: unknown, metodo: "POST" | "DELETE" = "POST"): Promise<{ ok: true; dados: T } | { ok: false; erro: string }> {
  try {
    const r = await fetch(url, { method: metodo, headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    const dados = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, erro: (dados as { erro?: string }).erro ?? "Não deu certo. Tente de novo em instantes." };
    return { ok: true, dados: dados as T };
  } catch {
    return { ok: false, erro: "Sem conexão. Confira a internet e tente de novo." };
  }
}
