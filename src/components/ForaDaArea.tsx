import Link from "next/link";
import { headers } from "next/headers";
import { localDoAcesso } from "@/lib/area";
import { SugerirCidade } from "./SugerirCidade";
import { sessaoAtual } from "@/lib/auth";
import { canaisSuporte } from "@/lib/suporte";
import { Cartao, estiloBotao, estiloBotaoClaro } from "./ui";

/**
 * Aparece no lugar do formulário para quem acessa de fora do DF e Entorno (ver src/lib/area.ts).
 * A pessoa continua podendo ver o site e entrar na conta; a equipe libera a conta no /admin se for engano.
 */
export async function ForaDaArea({ oQue, voltar }: { oQue: string; voltar: string }) {
  const [sessao, { whatsapp, email }] = [await sessaoAtual().catch(() => null), canaisSuporte()];
  const local = localDoAcesso(await headers());
  const recado = `Oi! Estou no DF/Entorno e o NaRota não me deixou ${oQue}. ${sessao?.email ? `Minha conta: ${sessao.email}` : ""}`.trim();
  return (
    <Cartao className="text-center">
      <p className="text-4xl" aria-hidden="true">📍</p>
      <h2 className="mt-2 titulo-cartao">Por enquanto, só no DF e Entorno</h2>
      <p className="mt-2 text-sm text-grafite/60">
        O NaRota liga você a profissionais perto de você, então para {oQue} é preciso estar no DF ou no Entorno.
        Pode continuar olhando o site à vontade.
      </p>
      <p className="mt-3 text-sm text-grafite/60">
        Está aqui e viu este aviso? Às vezes o 4G ou uma VPN mostram outro estado.{" "}
        {sessao ? "Fale com a gente que liberamos a sua conta." : "Entre na sua conta e fale com a gente que liberamos."}
      </p>
      <div className="mt-5 grid gap-2">
        {!sessao && <Link href={`/entrar?proximo=${encodeURIComponent(voltar)}`} className={estiloBotao}>Entrar na minha conta</Link>}
        {whatsapp ? (
          <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(recado)}`} target="_blank" rel="noopener noreferrer" className={sessao ? estiloBotao : estiloBotaoClaro}>
            Falar com o NaRota no WhatsApp
          </a>
        ) : email ? (
          <a href={`mailto:${email}?subject=${encodeURIComponent("Liberar minha conta")}&body=${encodeURIComponent(recado)}`} className={sessao ? estiloBotao : estiloBotaoClaro}>
            Falar com o NaRota por e-mail
          </a>
        ) : (
          <Link href="/ajuda" className={sessao ? estiloBotao : estiloBotaoClaro}>Falar com o NaRota</Link>
        )}
        <Link href="/buscar" className="text-sm font-semibold underline underline-offset-4">Continuar olhando os profissionais</Link>
      </div>
      <SugerirCidade cidadeInicial={local.pais === "BR" ? (local.cidade ?? "") : ""} ufInicial={local.pais === "BR" ? (local.uf ?? "") : ""} />
    </Cartao>
  );
}
