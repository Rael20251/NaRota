import Link from "next/link";
import { Logo } from "@/components/Logo";
import { OpcoesRegiao } from "@/components/OpcoesCatalogo";
import { AvisoDemo, Rodape } from "@/components/Pagina";

const entradas = [
  {
    href: "/buscar",
    titulo: "Buscar um profissional",
    sub: "Diarista, eletricista, encanador…",
    destaque: true,
  },
  { href: "/pedir", titulo: "Pedir orçamentos", sub: "Conte uma vez, até 3 profissionais te chamam", tag: "Novo" },
  { href: "/ofereco", titulo: "Ofereço meus serviços", sub: "Divulgue seu trabalho", tag: "Grátis" },
  { href: "/procuro-trabalho", titulo: "Procuro trabalho", sub: "Diárias, freelas e vagas", tag: "Grátis" },
  { href: "/contratar", titulo: "Preciso contratar", sub: "Publique uma diária ou vaga", tag: "Grátis" },
];

const passos = [
  { n: "1", t: "Escolha o serviço e a cidade", d: "Veja quem atende perto de você." },
  { n: "2", t: "Compare os perfis", d: "Avaliações de quem já contratou e selos que dizem o que foi conferido." },
  { n: "3", t: "Chame no WhatsApp", d: "Combine direto com o profissional. Sem taxa por contato." },
];

export default function Home() {
  return (
    <>
      <header className="bg-grafite">
        <div className="mx-auto max-w-5xl px-4 pb-14 pt-6 sm:pb-20">
          <div className="flex items-center justify-between gap-4">
            <Logo />
            <Link href="/entrar" className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold text-white/80 hover:bg-white/20">
              Entrar
            </Link>
          </div>
          <h1 className="mt-10 max-w-xl text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            Quem faz, <span className="text-limao">perto de você.</span>
          </h1>
          <p className="mt-4 max-w-lg text-lg text-white/70">
            Profissionais e oportunidades de trabalho no DF e no Entorno. Encontre, compare e chame no WhatsApp.
          </p>
          <form action="/buscar" method="get" role="search" className="mt-6 grid max-w-2xl gap-2 rounded-2xl bg-white p-2 sm:grid-cols-[1fr_200px_auto]">
            <label className="sr-only" htmlFor="busca-q">Profissão ou serviço</label>
            <input
              id="busca-q"
              name="q"
              placeholder="Profissão ou serviço: diarista, chuveiro…"
              className="w-full rounded-xl px-3 py-3 text-base outline-none focus:ring-2 focus:ring-limao"
            />
            <label className="sr-only" htmlFor="busca-regiao">Cidade</label>
            <select id="busca-regiao" name="regiao" defaultValue="" className="w-full rounded-xl bg-black/5 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-limao">
              <option value="">Todas as cidades</option>
              <OpcoesRegiao />
            </select>
            <button className="rounded-xl bg-limao px-5 py-3 font-bold text-grafite transition hover:brightness-95">Buscar</button>
          </form>
        </div>
      </header>
      <AvisoDemo />

      <main className="mx-auto mt-6 max-w-5xl px-4 pb-16">
        <nav aria-label="O que você precisa hoje?" className="grid gap-3 sm:grid-cols-2">
          {entradas.map((e) => (
            <Link
              key={e.href}
              href={e.href}
              className={`group flex items-center justify-between gap-4 rounded-2xl p-5 shadow-sm ring-1 transition hover:-translate-y-0.5 hover:shadow-md ${
                e.destaque
                  ? "bg-limao ring-limao sm:col-span-2"
                  : "bg-white ring-black/5"
              }`}
            >
              <span>
                <span className="block text-lg font-bold">{e.titulo}</span>
                <span className={`block text-sm ${e.destaque ? "text-grafite/70" : "text-grafite/60"}`}>{e.sub}</span>
              </span>
              {e.tag ? (
                <span className="shrink-0 rounded-full bg-grafite px-3 py-1 text-xs font-bold text-limao">{e.tag}</span>
              ) : (
                <span aria-hidden="true" className="text-2xl font-bold transition group-hover:translate-x-1">→</span>
              )}
            </Link>
          ))}
        </nav>

        <section className="mt-14">
          <h2 className="text-2xl font-extrabold tracking-tight">Como funciona</h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-3">
            {passos.map((p) => (
              <li key={p.n} className="rounded-2xl bg-white p-5 ring-1 ring-black/5">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-limao font-extrabold">{p.n}</span>
                <p className="mt-3 font-bold">{p.t}</p>
                <p className="mt-1 text-sm text-grafite/60">{p.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-14 rounded-2xl bg-grafite p-6 text-white sm:p-8">
          <h2 className="text-2xl font-extrabold tracking-tight">
            Faz algum serviço? <span className="text-limao">Cadastre-se grátis.</span>
          </h2>
          <p className="mt-2 max-w-xl text-white/70">
            Toque na sua profissão, marque o que faz e onde atende. Em 2 minutos seu anúncio fica pronto.
          </p>
          <Link
            href="/ofereco"
            className="mt-5 inline-block rounded-full bg-limao px-5 py-3 font-bold text-grafite"
          >
            Divulgar meu trabalho
          </Link>
        </section>
      </main>

      <Rodape />
    </>
  );
}
