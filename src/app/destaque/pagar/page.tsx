import type { Metadata } from "next";
import Link from "next/link";
import { GerarPix } from "@/components/PagarPix";
import { Pagina } from "@/components/Pagina";
import { Cartao, estiloBotaoEscuro, estiloCampo } from "@/components/ui";
import { reais } from "@/lib/dados";
import { alvoDoDestaque, ehProduto, pixAtivo, planos } from "@/lib/pagamentos";

export const metadata: Metadata = { title: "Pagar destaque · NaRota", robots: { index: false } };

type Busca = { plano?: string; perfil?: string; vaga?: string; link?: string };

/** Acha o id (uuid) no link colado: /profissional/<id> ou /oportunidade/<id>. */
function idDoLink(link?: string) {
  return link?.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0];
}

export default async function PagarDestaque({ searchParams }: { searchParams: Promise<Busca> }) {
  const b = await searchParams;
  const produto = ehProduto(b.plano) ? b.plano : "perfil_30d";
  const plano = planos[produto];
  const id = (plano.alvo === "perfil" ? b.perfil : b.vaga) ?? idDoLink(b.link);
  const alvo = id ? await alvoDoDestaque(plano.alvo, id) : null;

  return (
    <Pagina titulo={plano.nome} sub={`${reais(plano.valorCentavos / 100)} · ${plano.detalhe}`}>
      <Cartao className="mx-auto max-w-md">
        <p className="text-sm font-semibold text-grafite/60">Valor</p>
        <p className="text-4xl font-extrabold">{(plano.valorCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</p>
        <p className="mt-1 text-sm text-grafite/60">Pagamento avulso por Pix. Não renova sozinho. Aparece marcado como Patrocinado.</p>

        {!pixAtivo() ? (
          <p className="mt-5 rounded-xl bg-limao-claro p-3 text-sm font-semibold">O pagamento por Pix ainda não está disponível. Volte em breve.</p>
        ) : alvo ? (
          <>
            <div className="mt-5 rounded-xl bg-nevoa p-3 text-sm">
              <p className="text-grafite/60">{alvo.tipo === "perfil" ? "Perfil" : "Vaga"}</p>
              <p className="font-bold">{alvo.titulo}</p>
            </div>
            <GerarPix produto={produto} alvoId={alvo.id} />
          </>
        ) : (
          <form method="get" className="mt-5">
            <input type="hidden" name="plano" value={produto} />
            {id && <p role="alert" className="mb-3 text-sm font-semibold text-red-700">Não encontramos esse anúncio. Confira o link.</p>}
            <label className="block text-sm font-semibold">
              Link do seu {plano.alvo === "perfil" ? "perfil" : "anúncio de vaga"}
              <input name="link" required placeholder={plano.alvo === "perfil" ? "link do seu perfil (…/profissional/…)" : "link da sua vaga (…/oportunidade/…)"} className={`${estiloCampo} mt-1`} />
            </label>
            <p className="mt-1 text-xs text-grafite/50">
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
