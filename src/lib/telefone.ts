/** "5561999990000" → "(61) 99999-0000", para mostrar o número salvo. */
export function formatarTelefone(t: string | null | undefined) {
  if (!t) return "";
  const d = t.replace(/\D/g, "").replace(/^55/, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return t;
}

/** Mensagem do servidor quando o número novo da conta ainda não foi confirmado por código. */
export const MSG_CONFIRMAR_TELEFONE = "Confirme o número novo com o código do WhatsApp antes de salvar.";
