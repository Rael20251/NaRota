"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ContatoResumo, PerfilResumo } from "@/lib/historico";
import { nomeCategoria } from "@/lib/catalogo";
import { alternarFavorito, contatosGuardados, favoritos } from "@/lib/meus";
import { Heart, MessageCircle } from "lucide-react";
import { Vazio } from "./Vazio";
import { BotaoWhatsApp } from "./BotaoWhatsApp";
import { Cartao, estiloBotao } from "./ui";

type Dados = { perfis: PerfilResumo[]; contatos: ContatoResumo[]; logado: boolean };

const situacao: Record<string, string> = {
  aberto: "Aguardando você contar se fechou",
  ainda_nao: "Ainda não fechou",
  fechou: "Fechou",
  nao_fechou: "Não fechou",
  sem_resposta: "Sem resposta",
};

const dataBr = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

/** Favoritos e "Quem eu chamei", com Chamar de novo. Funciona sem conta (guardado no celular). */
export function MeusProfissionais() {
  const [aba, setAba] = useState<"salvos" | "chamei">("salvos");
  const [dados, setDados] = useState<Dados | null>(null);
  const [salvos, setSalvos] = useState<string[]>([]);
  const [titulos, setTitulos] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");

  useEffect(() => {
    const favs = favoritos();
    const locais = contatosGuardados();
    setSalvos(favs);
    setTitulos(Object.fromEntries(locais.map((c) => [c.pedidoId, c.titulo])));
    if (!favs.length && locais.length) setAba("chamei");
    fetch("/api/meus", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ perfis: favs, pedidos: locais.map((c) => c.pedidoId) }) })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Dados) => {
        setDados(d);
        if (!favs.length && d.contatos.length) setAba("chamei");
      })
      .catch(() => setErro("Não deu para carregar agora. Confira a internet."));
  }, []);

  const perfil = (id: string | null) => dados?.perfis.find((p) => p.id === id);
  const listaSalvos = salvos.map((id) => perfil(id)).filter((p): p is PerfilResumo => !!p);

  return (
    <div className="space-y-4">
      <div className="flex gap-2" role="tablist">
        {([
          ["salvos", `Salvos (${listaSalvos.length})`],
          ["chamei", `Quem eu chamei (${dados?.contatos.length ?? 0})`],
        ] as const).map(([id, t]) => (
          <button key={id} role="tab" aria-selected={aba === id} onClick={() => setAba(id)} className={`rounded-full px-4 py-2 text-sm font-bold ${aba === id ? "bg-grafite text-limao" : "bg-white ring-1 ring-linha"}`}>
            {t}
          </button>
        ))}
      </div>
      {erro && <p role="alert" className="font-semibold text-red-700">{erro}</p>}
      {!dados && !erro && <Cartao className="text-center text-grafite/60">Carregando…</Cartao>}

      {dados && aba === "salvos" && (
        listaSalvos.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {listaSalvos.map((p) => (
              <li key={p.id}>
                <Cartao className="space-y-3">
                  <div className="flex items-start gap-3">
                    {p.foto && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.foto} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                    )}
                    <div className="min-w-0 flex-1">
                      <Link href={`/profissional/${p.id}`} className="font-bold hover:underline">{p.nome}</Link>
                      <p className="text-sm text-grafite/60">{nomeCategoria(p.categoria)}</p>
                      {p.pausado && <p className="text-xs font-semibold text-amber-700">Anúncio em pausa</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        alternarFavorito(p.id);
                        setSalvos(favoritos());
                      }}
                      className="text-sm text-grafite/60 underline"
                    >
                      Remover
                    </button>
                  </div>
                  {!p.pausado && <BotaoWhatsApp perfilId={p.id} titulo={`${p.nome} · ${nomeCategoria(p.categoria)}`} rotulo="Chamar de novo" mensagem={`Olá, ${p.nome.split(" ")[0]}! Te achei no NaRota de novo. Você teria horário?`} />}
                </Cartao>
              </li>
            ))}
          </ul>
        ) : (
          <Vazio Icone={Heart} titulo="Ninguém salvo ainda" texto="Gostou de um profissional? Toque em Salvar no perfil e ele fica aqui, a um toque de distância.">
            <Link href="/buscar" className={estiloBotao}>Buscar profissionais</Link>
          </Vazio>
        )
      )}

      {dados && aba === "chamei" && (
        dados.contatos.length ? (
          <ul className="space-y-3">
            {dados.contatos.map((c) => {
              const p = perfil(c.perfilId);
              return (
                <li key={c.id}>
                  <Cartao className="space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-bold">{c.titulo || titulos[c.id] || "Contato"}</p>
                      <span className="text-sm text-grafite/60">{dataBr(c.em)}</span>
                    </div>
                    <p className="text-sm text-grafite/70">{situacao[c.estado] ?? c.estado}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
                      {(c.estado === "aberto" || c.estado === "ainda_nao") && <Link href={`/fechou/${c.id}`} className="underline">Contar se fechou</Link>}
                      {c.estado === "fechou" && !c.avaliou && <Link href={`/avaliar/${c.id}`} className="underline">Avaliar</Link>}
                      {c.estado === "fechou" && c.avaliou && <span className="text-grafite/60">Avaliado ✓</span>}
                      {p && <Link href={`/profissional/${p.id}`} className="underline">Ver perfil</Link>}
                      {c.oportunidadeId && <Link href={`/oportunidade/${c.oportunidadeId}`} className="underline">Ver vaga</Link>}
                    </div>
                    {p && !p.pausado && <BotaoWhatsApp perfilId={p.id} titulo={`${p.nome} · ${nomeCategoria(p.categoria)}`} rotulo="Chamar de novo" mensagem={`Olá, ${p.nome.split(" ")[0]}! Já te chamei pelo NaRota antes. Você teria horário?`} />}
                  </Cartao>
                </li>
              );
            })}
          </ul>
        ) : (
          <Vazio Icone={MessageCircle} titulo="Você ainda não chamou ninguém" texto="Quando você chamar alguém pelo NaRota, o contato fica guardado aqui para chamar de novo.">
            <Link href="/pedir" className={estiloBotao}>Pedir orçamentos</Link>
          </Vazio>
        )
      )}
      {dados && !dados.logado && (
        <p className="text-center text-xs text-grafite/60">
          Fica guardado só neste celular. <Link href="/entrar?proximo=/meus" className="underline">Entre na sua conta</Link> para ver os contatos em qualquer aparelho.
        </p>
      )}
    </div>
  );
}
