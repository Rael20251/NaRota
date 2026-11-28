import Link from "next/link";
import { Pagina } from "@/components/Pagina";
import { estiloBotao } from "@/components/ui";

export default function NaoEncontrado() {
  return (
    <Pagina>
      <div className="mx-auto max-w-md py-10 text-center">
        <p className="text-6xl font-extrabold text-limao-escuro">404</p>
        <h1 className="mt-2 text-2xl font-extrabold">Saímos da rota</h1>
        <p className="mt-2 text-grafite/60">Esta página não existe ou foi removida.</p>
        <Link href="/" className={`${estiloBotao} mt-6`}>Voltar ao início</Link>
      </div>
    </Pagina>
  );
}
