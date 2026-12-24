import type { Metadata } from "next";
import Link from "next/link";
import { GerarPix } from "@/components/PagarPix";
import { Pagina } from "@/components/Pagina";
import { Cartao, estiloBotaoEscuro, estiloCampo } from "@/components/ui";
import { nomeRegiao } from "@/lib/catalogo";
import { alvoDoDestaque, ehProduto, pixAtivo, planos, vagasDoDestaque } from "@/lib/pagamentos";

export const metadata: Metadata = { title: "Pagar destaque · NaRota", robots: { index: false } };

type Busca = { plano?: string; perfil?: string; vaga?: string; link?: string };

/** Acha o id (uuid) no link colado: /profissional/<id> ou /oportunidade/<id>. */
function idDoLink(link?: string) {
  return link?.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0];
}

const diaMes = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" });

export default async function PagarDestaque({ searchParams }: { searchParams: Promise<Busca> }) {
  const b = await searchParams;
  const produto = ehProduto(b.plano) ? b.plano : "perfil_30d";
  const plano = planos[produto];
  const valor = (plano.valorCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const id = (plano.alvo === "perfil" ? b.perfil : b.vaga) ?? idDoLink(b.link);
  const alvo = id ? await alvoDoDestaque(plano.alvo, id) : null;
  const vagas = alvo?.tipo === "perfil" ? await vagasDoDestaque(alvo.id) : null;
  const lotado = !!vagas && !vagas.livres.length;

  return (
    <Pagina coluna="estreita" titulo={plano.nome} sub={`${valor} · ${plano.detalhe}`}>
      <Cartao>
        <p className="text-sm font-semibold text-grafite/60">Valor</p>
        <p className="text-4xl font-extrabold">{valor}</p>
        <p className="mt-1 text-sm text-grafite/60">Pagamento avulso por Pix. Não renova sozinho. Aparece marcado como Patrocinado.</p>

        {!pixAtivo() ? (
          <p className="mt-5 rounded-xl bg-limao-claro p-3 text-sm font-semibold">O pagamento por Pix ainda não está disponível. Volte em breve.</p>
        ) : alvo ? (
          <>
            <div className="mt-5 rounded-xl bg-nevoa p-3 text-sm">
              <p className="text-grafite/60">{alvo.tipo === "perfil" ? "Perfil" : "Vaga"}</p>
              <p className="font-bold">{alvo.titulo}</p>
            </div>
            {vagas && !lotado && (
              <p className="mt-3 text-sm">
                Aparece no topo em <b>{vagas.livres.map(nomeRegiao).join(", ")}</b>.
              </p>
            )}
            {vagas && vagas.cheias.length > 0 && (
              <div className="mt-3 rounded-xl bg-limao-claro p-3 text-sm">
                <p className="font-semibold">{lotado ? "As 3 vagas do topo estão ocupadas" : "Sem vaga no topo nestas regiões"}</p>
                <ul className="mt-1 space-y-0.5 text-grafite/70">
                  {vagas.cheias.map((c) => (
                    <li key={c.regiao}>{nomeRegiao(c.regiao)}: próxima vaga em {diaMes(c.abreEm)}</li>
                  ))}
                </ul>
                {lotado && <p className="mt-2 text-grafite/70">Seu anúncio continua na busca, de graça. A data pode mudar se alguém renovar.</p>}
              </div>
            )}
            {!lotado && <GerarPix rota="/api/destaques" corpo={{ produto, alvoId: alvo.id }} pagina="/destaque/pedido" />}
          </>
        ) : (
          <form method="get" className="mt-5">
            <input type="hidden" name="plano" value={produto} />
            {id && <p role="alert" className="mb-3 text-sm font-semibold text-red-700">Não encontramos esse anúncio. Confira o link.</p>}
            <label className="block text-sm font-semibold">
              Link do seu {plano.alvo === "perfil" ? "perfil" : "anúncio de vaga"}
              <input name="link" required placeholder={plano.alvo === "perfil" ? "link do seu perfil (…/profissional/…)" : "link da sua vaga (…/oportunidade/…)"} className={`${estiloCampo} mt-1`} />
            </label>
            <p className="mt-1 text-xs text-grafite/60">
              Dica: abra seu {plano.alvo === "perfil" ? "perfil" : "anúncio"} e toque em “Destacar”, que já traz tudo preenchido.
            </p>
            <button className={`${estiloBotaoEscuro} mt-4 w-full`}>Continuar</button>
          </form>
        )}
        <Link href="/destaque" className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">Ver outros planos</Link>
      </Cartao>
    </Pagina>
  );
}
