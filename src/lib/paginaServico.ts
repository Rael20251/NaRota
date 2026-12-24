import { categorias, nomeCategoria } from "./catalogo";
import { servicosSugeridos } from "./servicos";

/** Profissões que têm página própria em /servicos/[profissao]. "Outros" não tem: não há o que explicar. */
export const profissoesComPagina = categorias.filter((c) => c.slug !== "outros");

/** "Reparos gerais (marido de aluguel)" vira "Reparos gerais"; "Diarista e limpeza" vira "Diarista". */
export const nomeCurtoProfissao = (slug: string) => nomeCategoria(slug).split(/ e | \(/)[0];

// Dicas para quem contrata, tiradas de docs/REGRAS-PROFISSOES.md (só o que já foi analisado lá).
const DICAS: Record<string, string> = {
  diarista: "Combine antes o que entra na faxina, quantas horas e quem leva os produtos.",
  eletricista: "Projeto e laudo elétrico só com profissional registrado no CREA ou no CFT.",
  pedreiro: "Reforma que mexe em estrutura precisa de engenheiro ou arquiteto responsável.",
  serralheiro: "Guarda-corpo e box precisam de vidro temperado ou laminado.",
  jardinagem: "Poda em área pública precisa de autorização do governo.",
  cuidados: "Peça referências e faça uma conversa antes. Procedimento de enfermagem só com registro no COREN.",
  baba: "Peça referências e faça uma conversa antes do primeiro dia.",
  fretes: "Combine o valor antes e confira a placa do veículo.",
  motorista: "Transporte de pessoas e entregas exigem CNH com atividade remunerada (EAR).",
  mecanico: "Peça o orçamento por escrito e as peças trocadas de volta.",
  tecnico: "Faça uma cópia dos seus dados e saia das suas contas antes de entregar o aparelho.",
  aulas: "Em aulas para crianças, prefira que um adulto esteja em casa.",
  pets: "Vacinas e tratamentos só com veterinário registrado no CRMV.",
  contador: "Abrir o MEI é gratuito no gov.br. Só quem tem CRC pode se apresentar como contador.",
  despachante: "Desconfie de quem promete CNH sem exame ou cancelamento de multa.",
  fotografo: "Combine por escrito quantas fotos recebe e em qual prazo.",
  personal: "Confira o registro no conselho da profissão: CREF, CRN ou CREFITO.",
};

export const dicaDaProfissao = (slug: string) => DICAS[slug] ?? "Peça o orçamento por escrito antes de começar.";

export type PerguntaServico = { p: string; r: string };

/** Perguntas da página do serviço. A mesma lista vai para a tela. */
export function perguntasDoServico(slug: string): PerguntaServico[] {
  const lista = (servicosSugeridos[slug] ?? []).slice(0, 4).join(", ").toLowerCase();
  return [
    { p: "O NaRota cobra alguma taxa?", r: "Não. Pedir orçamento e chamar no WhatsApp é grátis. O valor do serviço você combina e paga direto ao profissional." },
    { p: "Que serviços posso pedir?", r: `Os mais comuns são ${lista}. Se o seu não estiver na lista, descreva no pedido.` },
    { p: "E se ainda não houver ninguém na minha região?", r: "Faça o pedido mesmo assim. Ele fica guardado e a equipe do NaRota procura alguém para você." },
    { p: "Quais regiões são atendidas?", r: "Todo o Distrito Federal e as cidades do Entorno, em Goiás." },
  ];
}
