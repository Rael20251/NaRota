import { categorias, nomeRegiao } from "./catalogo";

/** Serviços sugeridos por profissão, para a pessoa só tocar e marcar no cadastro. */
export const servicosSugeridos: Record<string, string[]> = {
  diarista: ["Faxina completa", "Limpeza do dia a dia", "Passar roupa", "Organização", "Limpeza pós-obra", "Lavar roupa"],
  reparos: ["Pequenos consertos", "Instalar prateleira", "Trocar fechadura", "Instalar cortina", "Pendurar quadros", "Vedação"],
  eletricista: ["Trocar tomada", "Instalar chuveiro", "Instalar luminária", "Quadro de disjuntores", "Fiação nova", "Ventilador de teto"],
  encanador: ["Vazamento", "Trocar torneira", "Desentupimento", "Caixa d'água", "Instalar vaso", "Aquecedor"],
  pedreiro: ["Reforma", "Piso e azulejo", "Alvenaria", "Reboco", "Contrapiso", "Telhado"],
  pintor: ["Pintura de parede", "Pintura de fachada", "Textura", "Grafiato", "Massa corrida", "Pintura de portão"],
  montador: ["Montar móveis", "Desmontar móveis", "Montar guarda-roupa", "Montar cozinha", "Instalar painel de TV"],
  marceneiro: ["Móveis planejados", "Conserto de móveis", "Portas", "Armários", "Deck de madeira"],
  serralheiro: ["Portão", "Grade", "Solda", "Vidro", "Box de banheiro", "Espelho"],
  "ar-condicionado": ["Instalar ar-condicionado", "Limpeza de ar-condicionado", "Conserto de geladeira", "Recarga de gás"],
  jardinagem: ["Cortar grama", "Poda", "Paisagismo", "Limpeza de piscina", "Limpeza de lote"],
  eventos: ["Garçom", "Barman", "Cozinheiro(a)", "Churrasqueiro", "Copeira", "Recepção"],
  cuidados: ["Cuidado de idosos", "Acompanhante hospitalar", "Plantão noturno", "Ajuda com banho e remédios"],
  baba: ["Babá diarista", "Babá folguista", "Babá noturna", "Levar e buscar na escola"],
  beleza: ["Manicure e pedicure", "Cabelo", "Tranças", "Maquiagem", "Sobrancelha", "Depilação"],
  costura: ["Ajustes de roupa", "Barra", "Conserto de roupa", "Roupas sob medida"],
  fretes: ["Frete pequeno", "Mudança", "Carreto", "Entulho"],
  motorista: ["Motorista particular", "Entregas de moto", "Entregas de carro", "Levar e buscar pessoas"],
  mecanico: ["Mecânica geral", "Troca de óleo", "Freios", "Elétrica de carro", "Lava-jato", "Mecânica de moto"],
  tecnico: ["Conserto de celular", "Conserto de computador", "Formatação", "Instalar internet e Wi-Fi", "Câmeras"],
  aulas: ["Reforço escolar", "Matemática", "Português", "Inglês", "Música", "Alfabetização"],
  pets: ["Passeio com cães", "Banho e tosa", "Cuidar em casa", "Adestramento"],
  seguranca: ["Porteiro", "Vigia", "Segurança de eventos", "Controle de acesso"],
  outros: [],
};

const nomeCurto = (slug: string) => {
  const nome = categorias.find((c) => c.slug === slug)?.nome ?? "Serviços";
  return nome.split(/ e | \(/)[0];
};

/** Título do anúncio montado a partir da profissão e dos 2 primeiros serviços. Máximo de 80 letras. */
export function tituloPadrao(categoria: string, servicos: string[]) {
  const base = nomeCurto(categoria);
  const extra = servicos.slice(0, 2).map((s) => s.toLowerCase()).join(" e ");
  const t = extra ? `${base} · ${extra}` : base;
  return t.length > 80 ? `${t.slice(0, 79)}…` : t;
}

const lista = (itens: string[]) =>
  itens.length <= 1 ? (itens[0] ?? "") : `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;

/** Texto "Sobre" usado quando a pessoa não escreve nada. Usa só o que ela marcou. */
export function descricaoPadrao(p: { tipo: "servicos" | "trabalho"; categoria: string; servicos: string[]; regioes: string[] }) {
  const oque = p.servicos.length ? lista(p.servicos.map((s) => s.toLowerCase())) : nomeCurto(p.categoria).toLowerCase();
  const onde = p.regioes.length ? ` Atendo em ${lista(p.regioes.slice(0, 5).map(nomeRegiao))}${p.regioes.length > 5 ? " e região" : ""}.` : "";
  const inicio = p.tipo === "trabalho" ? `Estou disponível para trabalhar com ${oque}.` : `Trabalho com ${oque}.`;
  return `${inicio}${onde} Me chame no WhatsApp para combinar.`;
}
