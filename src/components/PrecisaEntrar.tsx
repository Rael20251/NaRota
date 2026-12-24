import Link from "next/link";
import { Cartao, estiloBotao, estiloBotaoClaro } from "./ui";

/** Aviso para quem tenta publicar sem estar logado. */
export function PrecisaEntrar({ proximo, oQue }: { proximo: string; oQue: string }) {
  return (
    <Cartao className="text-center">
      <p className="text-4xl" aria-hidden="true">🔑</p>
      <h2 className="mt-2 titulo-cartao">Entre para {oQue}</h2>
      <p className="mt-2 text-sm text-grafite/60">
        É grátis e leva 1 minuto, sem senha. Com a conta você edita, encerra e acompanha o que publicou.
      </p>
      <Link href={`/entrar?proximo=${encodeURIComponent(proximo)}`} className={`${estiloBotao} mt-5 w-full`}>Entrar ou criar conta</Link>
    </Cartao>
  );
}

/** Aviso de limite do plano grátis. */
export function LimiteGratis({ texto }: { texto: string }) {
  return (
    <Cartao className="text-center">
      <h2 className="titulo-cartao">Você já usou o anúncio grátis</h2>
      <p className="mt-2 text-sm text-grafite/60">{texto}</p>
      <div className="mt-5 grid gap-2">
        <Link href="/conta" className={estiloBotao}>Ir para minha conta</Link>
        <Link href="/destaque" className={estiloBotaoClaro}>Ver opções de destaque</Link>
      </div>
    </Cartao>
  );
}

/** Conta bloqueada pela equipe. */
export function ContaSuspensa() {
  return (
    <Cartao className="mx-auto max-w-md text-center">
      <h2 className="titulo-cartao">Sua conta está suspensa</h2>
      <p className="mt-2 text-sm text-grafite/60">
        A equipe do NaRota suspendeu esta conta, e os anúncios dela não aparecem. Se você acha que foi engano, fale com a gente.
      </p>
      <Link href="/ajuda" className={`${estiloBotao} mt-5 w-full`}>Falar com a equipe</Link>
      <form action="/auth/sair" method="post" className="mt-2">
        <button className={`${estiloBotaoClaro} w-full`}>Sair da conta</button>
      </form>
    </Cartao>
  );
}
