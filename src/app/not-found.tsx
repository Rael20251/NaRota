import Link from "next/link";
import { Pagina } from "@/components/Pagina";
import { Letreiro } from "@/components/Letreiro";
import { colunasProfissao } from "@/lib/letreiro";
import { estiloBotao, estiloBotaoClaro } from "@/components/ui";

export default function NaoEncontrado() {
  return (
    <Pagina>
      <div className="mx-auto max-w-md py-10 text-center">
        <div data-cena aria-hidden="true"><Letreiro colunas={colunasProfissao("fora da rota")} acende className="block h-auto w-full drop-shadow-xl" /></div>
        <h1 className="mt-8 titulo-destaque">Saímos da rota</h1>
        <p className="mt-2 text-grafite/60">Esta página não existe ou saiu do ar. Bora voltar para o caminho?</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className={estiloBotao}>Voltar ao início</Link>
          <Link href="/servicos" className={estiloBotaoClaro}>Ver os serviços</Link>
        </div>
      </div>
    </Pagina>
  );
}
