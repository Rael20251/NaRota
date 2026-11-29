import Link from "next/link";
import { Pagina } from "@/components/Pagina";
import { Cartao, estiloBotaoClaro } from "@/components/ui";

export const metadata = { title: "Dicas de segurança · NaRota", description: "Como contratar e trabalhar com segurança pelo NaRota." };

const blocos = [
  {
    titulo: "Para quem contrata",
    itens: [
      "Combine tudo por escrito no WhatsApp: o que vai ser feito, o preço, o dia e o horário.",
      "Não pague tudo adiantado. Se precisar de material, peça a nota ou compre você mesmo.",
      "Veja as avaliações, o selo e as fotos dos trabalhos antes de chamar.",
      "Se possível, tenha alguém em casa no primeiro serviço.",
      "Depois do serviço, responda o “Fechou?” e avalie. Isso protege os próximos vizinhos.",
    ],
  },
  {
    titulo: "Para quem trabalha",
    itens: [
      "Vaga de verdade não cobra de quem trabalha: desconfie de quem pede dinheiro para cadastro, uniforme ou para “liberar” a vaga.",
      "Confirme o endereço e o nome de quem vai te receber antes de sair de casa.",
      "Combine o valor e a forma de pagamento antes de começar.",
      "Avise alguém de confiança onde você vai trabalhar.",
      "Use a confirmação da véspera: ela mostra aos clientes que você cumpre o combinado.",
    ],
  },
  {
    titulo: "Golpes comuns",
    itens: [
      "Pedido de Pix para “reservar” um profissional ou uma vaga.",
      "Mensagem dizendo ser do NaRota pedindo código, senha ou pagamento. O NaRota nunca pede isso.",
      "Link estranho para “confirmar o cadastro” fora do site do NaRota.",
      "Proposta boa demais para uma diária (“R$ 500 por dia, sem experiência”).",
    ],
  },
];

export default function Seguranca() {
  return (
    <Pagina titulo="Dicas de segurança" sub="O NaRota liga vizinhos e profissionais, e o combinado é feito direto entre vocês. Estas dicas ajudam a evitar problemas.">
      <div className="grid gap-4 md:grid-cols-3">
        {blocos.map((b) => (
          <Cartao key={b.titulo}>
            <h2 className="text-lg font-extrabold">{b.titulo}</h2>
            <ul className="mt-3 space-y-2 text-sm text-grafite/80">
              {b.itens.map((i) => (
                <li key={i} className="flex gap-2">
                  <span aria-hidden="true" className="text-limao-escuro">●</span>
                  <span>{i}</span>
                </li>
              ))}
            </ul>
          </Cartao>
        ))}
      </div>
      <Cartao className="mt-4">
        <h2 className="text-lg font-extrabold">Viu algo errado?</h2>
        <p className="mt-1 text-sm text-grafite/70">
          Em todo perfil e toda vaga há o link “Denunciar”. A equipe revisa e pode tirar o anúncio do ar. Em caso de crime, procure a polícia (190).
        </p>
        <Link href="/ajuda" className={`${estiloBotaoClaro} mt-4`}>Falar com a equipe</Link>
      </Cartao>
    </Pagina>
  );
}
