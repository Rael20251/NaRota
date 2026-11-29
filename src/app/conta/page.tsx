import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { MinhaConta } from "@/components/MinhaConta";
import { Pagina } from "@/components/Pagina";
import { Cartao } from "@/components/ui";
import { COOKIE_ORIGEM } from "@/middleware";
import { authAtiva, sessaoAtual } from "@/lib/auth";
import { contaDaSessao, resumoDaConta } from "@/lib/contas";

export const metadata: Metadata = { title: "Minha conta · NaRota", robots: { index: false } };

export default async function ContaPage() {
  if (!authAtiva()) {
    return (
      <Pagina titulo="Minha conta">
        <Cartao className="mx-auto max-w-md text-center">
          <p className="text-grafite/70">O login ainda não foi ligado neste site.</p>
        </Cartao>
      </Pagina>
    );
  }
  const sessao = await sessaoAtual();
  if (!sessao) redirect("/entrar?proximo=/conta");
  const conta = await contaDaSessao(sessao, (await cookies()).get(COOKIE_ORIGEM)?.value);
  if (!conta) redirect("/entrar");
  const resumo = await resumoDaConta(conta.id);
  return (
    <Pagina titulo={`Olá, ${conta.nome.split(" ")[0]}`} sub={sessao.email ?? undefined}>
      <MinhaConta conta={conta} {...resumo} />
    </Pagina>
  );
}
