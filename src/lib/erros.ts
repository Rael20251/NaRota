/** Erro que pode ser mostrado para a pessoa (limite do plano, número repetido…). */
export class ErroConta extends Error {
  constructor(
    msg: string,
    public status = 400,
  ) {
    super(msg);
  }
}

/** Converte erros conhecidos do banco em mensagens para a pessoa; o resto vira erro interno. */
export function erroDoBanco(contexto: string, erro: { message: string; code?: string } | null) {
  if (!erro) return;
  if (erro.message.includes("limite_plano")) {
    const msg = erro.message.replace(/^.*limite_plano: /, "");
    throw new ErroConta(`${msg.charAt(0).toUpperCase()}${msg.slice(1)}. Exclua ou encerre o atual em "Minha conta" para publicar outro.`, 409);
  }
  if (erro.code === "23505" && erro.message.includes("telefone")) {
    throw new ErroConta("Este WhatsApp já está em outra conta. Use outro número ou entre na outra conta.", 409);
  }
  throw new Error(`${contexto}: ${erro.message}`);
}
