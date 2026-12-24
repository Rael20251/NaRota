import Link from "next/link";
import { Check } from "lucide-react";
import { Pagina } from "@/components/Pagina";
import { Cartao, estiloBotao } from "@/components/ui";

export const metadata = { title: "Dicas para fechar mais · NaRota", description: "Como montar um bom anúncio no NaRota e receber mais chamadas." };

const passos = [
  ["Conte o que você faz do seu jeito", "Escreva ou fale como se estivesse explicando para um vizinho: há quanto tempo trabalha, o que faz e o que leva. A gente organiza o anúncio."],
  ["Diga onde você atende", "Marque todas as regiões aonde você aceita ir. Quem mora lá vai te achar."],
  ["Coloque o preço", "Uma faixa (“de R$ 150 a R$ 180 a diária”) já ajuda muito. Anúncio sem preço recebe menos chamadas."],
  ["Marque os dias", "Diga em que dias você costuma estar livre."],
  ["Ponha fotos dos trabalhos", "Até 6 fotos de serviços que você fez. É o que mais passa confiança. Em Minha conta, “Adicionar fotos”."],
  ["Confirme seu WhatsApp", "Com o número confirmado, seu anúncio ganha o selo “Telefone confirmado”."],
];

const dicas = [
  "Seja específico: “troco chuveiro, tomada e resistência” é melhor que “faço de tudo”.",
  "Responda rápido: quem responde primeiro geralmente fecha. Clientes podem marcar “Respondeu rápido” na avaliação.",
  "Confirme a presença na véspera, quando o NaRota perguntar. O perfil mostra quantas vezes você compareceu.",
  "Depois do serviço, responda o “Fechou?”. Só quem confirma pode avaliar, e boas avaliações te colocam mais para cima.",
  "Peça para clientes antigos te chamarem pelo NaRota e avaliarem.",
  "Vai sair de férias ou está com a agenda cheia? Pause o anúncio em Minha conta, sem apagar nada.",
  "Fique de olho em “Pedidos para você” e “Vagas para você”, em Minha conta.",
];

export default function Dicas() {
  return (
    <Pagina titulo="Dicas para fechar mais" sub="O que faz um anúncio receber mais chamadas no NaRota.">
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Cartao>
          <h2 className="titulo-cartao">Como montar um bom anúncio</h2>
          <ol className="mt-4 space-y-4">
            {passos.map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-limao text-sm font-extrabold">{i + 1}</span>
                <div>
                  <p className="font-bold">{t}</p>
                  <p className="text-sm text-grafite/70">{d}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link href="/ofereco" className={`${estiloBotao} mt-6`}>Criar ou editar meu anúncio</Link>
        </Cartao>
        <Cartao>
          <h2 className="titulo-cartao">Dicas que fazem diferença</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {dicas.map((d) => (
              <li key={d} className="flex gap-2">
                <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-verde" strokeWidth={2.6} />
                <span>{d}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm">
            <Link href="/seguranca" className="font-semibold underline underline-offset-4">Dicas de segurança</Link>
          </p>
        </Cartao>
      </div>
    </Pagina>
  );
}
