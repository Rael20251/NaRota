import Link from "next/link";
import { Check } from "lucide-react";
import { CenaDestaque } from "@/components/CenaDestaque";
import { Pagina } from "@/components/Pagina";
import { Cartao, estiloBotao, estiloBotaoEscuro } from "@/components/ui";
import { MAX_DESTAQUES } from "@/lib/destaque";
import { pixAtivo } from "@/lib/pagamentos";

export const metadata = { title: "Destaque · NaRota", description: "Apareça no topo da busca da sua região por alguns dias, pagando por Pix. Sem taxa por contato." };

const planos = [
  { id: "perfil_7d", nome: "Destaque 7 dias", preco: "R$ 4,90", para: "Profissionais", itens: ["Seu perfil no topo da sua profissão e regiões", `Só ${MAX_DESTAQUES} vagas por profissão em cada região`, "Marcado como Patrocinado", "Ideal para testar"] },
  { id: "perfil_30d", nome: "Destaque 30 dias", preco: "R$ 14,90", para: "Profissionais", itens: ["Tudo do plano de 7 dias", "Um mês inteiro em destaque", "Sai por menos de R$ 0,50 por dia"], melhor: true },
  { id: "vaga", nome: "Vaga em destaque", preco: "R$ 19,90", para: "Empresas e condomínios", itens: ["Vaga no topo de Procuro trabalho", "Fica em destaque até ser preenchida (máx. 15 dias)", "Mais candidatos, mais rápido"], ancora: "vaga" },
];

export default async function Destaque({ searchParams }: { searchParams: Promise<{ perfil?: string; vaga?: string }> }) {
  const b = await searchParams;
  const pix = pixAtivo();
  // Se veio de um anúncio, o link de pagamento já leva o anúncio junto.
  const linkPagar = (plano: string) => {
    const q = new URLSearchParams({ plano });
    if (plano === "vaga" ? b.vaga : b.perfil) q.set(plano === "vaga" ? "vaga" : "perfil", (plano === "vaga" ? b.vaga : b.perfil)!);
    return `/destaque/pagar?${q}`;
  };
  return (
    <Pagina titulo="Apareça primeiro" sub="Perfil e contato são sempre grátis. O destaque é para quem quer mais visibilidade.">
      <CenaDestaque />
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {planos.map((p) => (
          <Cartao key={p.id} className={p.melhor ? "ring-2 ring-limao" : ""}>
            <div id={p.ancora} className="flex items-center justify-between">
              <p className="text-sm font-semibold text-grafite/60">{p.para}</p>
              {p.melhor && <span className="rounded-full bg-limao px-2.5 py-1 text-xs font-bold">Melhor valor</span>}
            </div>
            <h2 className="mt-1 titulo-cartao">{p.nome}</h2>
            <p className="mt-2 font-titulo text-4xl font-extrabold tracking-tight">{p.preco}</p>
            <ul className="mt-4 space-y-2 text-sm">
              {p.itens.map((i) => (
                <li key={i} className="flex gap-2"><Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-verde" strokeWidth={2.6} />{i}</li>
              ))}
            </ul>
            {pix ? (
              <Link href={linkPagar(p.id)} className={`${p.melhor ? estiloBotao : estiloBotaoEscuro} mt-6 w-full`}>Pagar com Pix</Link>
            ) : (
              <button disabled className={`${p.melhor ? estiloBotao : estiloBotaoEscuro} mt-6 w-full`}>Pagar com Pix (em breve)</button>
            )}
          </Cartao>
        ))}
      </div>
      <Cartao className="mt-6">
        <h2 className="titulo-cartao">Regras do destaque</h2>
        <ul className="mt-4 grid gap-x-8 gap-y-3 text-sm text-grafite/75 md:grid-cols-2 [&>li]:relative [&>li]:pl-5 [&>li]:before:absolute [&>li]:before:left-0 [&>li]:before:top-1.5 [&>li]:before:h-2 [&>li]:before:w-2 [&>li]:before:rounded-full [&>li]:before:bg-limao-escuro">
          <li>Todo destaque aparece marcado como Patrocinado.</li>
          <li>Cabem só {MAX_DESTAQUES} perfis em destaque por profissão em cada região. Antes de pagar, você vê onde ainda há vaga.</li>
          <li>Na busca sem profissão ou região escolhida, os destaques se revezam no topo a cada dia.</li>
          <li>Destaque não muda avaliações nem esconde outros profissionais.</li>
          <li>Pagamento avulso por Pix. Não é assinatura e não renova sozinho.</li>
          <li>O destaque só começa depois que o pagamento é confirmado e termina sozinho no fim do prazo.</li>
          <li>O NaRota nunca cobra para alguém ser encontrado ou chamado.</li>
        </ul>
        <Link href="/ofereco" className="mt-4 inline-block font-semibold underline underline-offset-4">Ainda não tem perfil? Crie grátis</Link>
      </Cartao>
    </Pagina>
  );
}
