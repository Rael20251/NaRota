"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { OpcoesCategoria, OpcoesRegiao } from "./OpcoesCatalogo";
import { enviar } from "@/lib/enviar";
import { descreverQuando, hojeEmBrasilia, tiposOportunidade } from "@/lib/quando";
import { ConfirmarTelefone } from "./ConfirmarTelefone";
import { CampoIsca, Cartao, estiloBotao, estiloBotaoClaro, estiloCampo, Falta } from "./ui";

/** O que veio da busca (/buscar → "Publicar o que preciso"). */
export type SugestaoVaga = { categoria?: string; regiao?: string; titulo?: string; dataInicio?: string };

const RASCUNHO = "narota_rascunho_vaga";

export function PublicarVaga({
  inicial,
  sugestao,
  exigirCodigo = false,
  entrarAntes,
}: {
  inicial?: { quem: string; zap: string };
  sugestao?: SugestaoVaga;
  /** Pede o código do WhatsApp antes de publicar (quando o envio automático está ligado). */
  exigirCodigo?: boolean;
  /** Sem conta: a pessoa preenche tudo e só entra no fim. Caminho para voltar depois de entrar. */
  entrarAntes?: string;
}) {
  const [zapConfirmado, setZapConfirmado] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [vagaId, setVagaId] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [salvoDeVerdade, setSalvoDeVerdade] = useState(false);
  const isca = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({
    quem: inicial?.quem ?? "",
    titulo: sugestao?.titulo ?? "",
    categoria: sugestao?.categoria ?? "",
    regiao: sugestao?.regiao ?? "",
    tipo: "diaria",
    dataInicio: sugestao?.dataInicio ?? "",
    dataFim: "",
    horaInicio: "",
    horaFim: "",
    dataFlexivel: false,
    horarioACombinar: false,
    detalheHorario: "",
    valor: "",
    unidade: "por diária",
    descricao: "",
    requisitos: "",
    zap: inicial?.zap ?? "",
    aceite: false,
  });
  const muda = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });
  const hoje = hojeEmBrasilia();
  const dataOk = f.dataFlexivel || (!!f.dataInicio && f.dataInicio >= hoje && (!f.dataFim || f.dataFim >= f.dataInicio));
  const horaOk = f.horarioACombinar || !!f.horaInicio;
  // O botão só libera com tudo preenchido: diz o que falta, para ninguém ficar procurando.
  const falta = [
    !f.quem && "quem contrata",
    !f.titulo && "o que precisa",
    !f.categoria && "área",
    !f.regiao && "cidade",
    !dataOk && "data",
    !horaOk && "horário",
    !f.descricao && "descrição",
    f.zap.replace(/\D/g, "").length < 10 && "WhatsApp com DDD",
    exigirCodigo && !entrarAntes && !zapConfirmado && "confirmar o WhatsApp",
    !f.aceite && "aceitar os Termos",
  ].filter(Boolean) as string[];
  const valido = f.quem && f.categoria && f.regiao && f.titulo && dataOk && horaOk && f.descricao && f.zap.replace(/\D/g, "").length >= 10 && f.aceite && (!exigirCodigo || !!entrarAntes || zapConfirmado);
  const agenda = {
    dataInicio: f.dataFlexivel ? null : f.dataInicio || null,
    dataFim: f.dataFlexivel || !f.dataFim ? null : f.dataFim,
    horaInicio: f.horarioACombinar ? null : f.horaInicio || null,
    horaFim: f.horarioACombinar || !f.horaFim ? null : f.horaFim,
    dataFlexivel: f.dataFlexivel,
    horarioACombinar: f.horarioACombinar,
    detalhe: f.detalheHorario,
  };

  // Rascunho: se a pessoa sair (ex.: para fazer login) e voltar, o que digitou continua aqui.
  const restaurado = useRef(false);
  useEffect(() => {
    if (restaurado.current) return;
    restaurado.current = true;
    try {
      const salvo = sessionStorage.getItem(RASCUNHO);
      if (!salvo) return;
      const r = JSON.parse(salvo) as Partial<typeof f>;
      // O que veio da busca agora vale mais que o rascunho antigo.
      const daBusca = Object.fromEntries(Object.entries(sugestao ?? {}).filter(([, v]) => v));
      setF((atual) => ({ ...atual, ...r, ...daBusca, aceite: false, zap: r.zap || atual.zap, quem: r.quem || atual.quem }));
    } catch {
      // Sem acesso ao armazenamento do navegador: segue sem rascunho.
    }
  }, [sugestao]);
  useEffect(() => {
    if (!restaurado.current || enviado) return;
    try {
      sessionStorage.setItem(RASCUNHO, JSON.stringify({ ...f, aceite: false }));
    } catch {
      // idem
    }
  }, [f, enviado]);

  async function publicar() {
    setEnviando(true);
    setErro("");
    const valor = f.valor.trim() ? Math.round(Number(f.valor.replace(/[^\d,.]/g, "").replace(",", "."))) : null;
    const r = await enviar<{ id: string }>("/api/vagas", {
      quem: f.quem,
      titulo: f.titulo,
      categoria: f.categoria,
      regiao: f.regiao,
      tipo: f.tipo,
      ...agenda,
      detalheHorario: f.detalheHorario,
      unidade: f.unidade,
      descricao: f.descricao,
      requisitos: f.requisitos,
      aceite: f.aceite,
      telefone: f.zap,
      valor: Number.isFinite(valor) ? valor : null,
      site: isca.current?.value,
    });
    setEnviando(false);
    if (!r.ok) return setErro(r.erro);
    try {
      sessionStorage.removeItem(RASCUNHO);
    } catch {
      // idem
    }
    setSalvoDeVerdade(r.dados.id !== "demo");
    setVagaId(r.dados.id !== "demo" ? r.dados.id : "");
    setEnviado(true);
  }

  if (enviado) {
    return (
      <Cartao className="text-center">
        <p className="text-5xl" aria-hidden="true">📣</p>
        <h2 className="mt-2 titulo-destaque">Oportunidade enviada!</h2>
        <p className="mx-auto mt-2 max-w-md text-grafite/70">
          {salvoDeVerdade
            ? "Ela aparece em “Procuro trabalho” depois de uma revisão rápida, e os interessados te chamam no WhatsApp."
            : "Na versão de demonstração ela não é salva. Na versão real, aparece em “Procuro trabalho” depois de uma revisão rápida."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href={vagaId ? `/destaque/pagar?plano=vaga&vaga=${vagaId}` : "/destaque#vaga"} className={estiloBotao}>Destacar a vaga</Link>
          <Link href="/buscar" className={estiloBotaoClaro}>Buscar profissionais agora</Link>
        </div>
      </Cartao>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valido) return;
        if (entrarAntes) {
          // O rascunho já está guardado (sessionStorage): entra e volta para o formulário preenchido.
          try {
            sessionStorage.setItem(RASCUNHO, JSON.stringify({ ...f, aceite: false }));
          } catch {
            // Segue para o login mesmo assim.
          }
          window.location.assign(`/entrar?proximo=${encodeURIComponent(entrarAntes)}`);
          return;
        }
        publicar();
      }}
      className="relative"
    >
      <CampoIsca ref={isca} />
      <Cartao>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold sm:col-span-2">
            Quem está contratando
            <input value={f.quem} onChange={muda("quem")} placeholder="Ex.: Família na Asa Sul, Buffet Ipê, Condomínio X" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold sm:col-span-2">
            O que você precisa
            <input value={f.titulo} onChange={muda("titulo")} placeholder="Ex.: Garçom para festa de aniversário" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold">
            Área
            <select value={f.categoria} onChange={muda("categoria")} className={`${estiloCampo} mt-1`}>
              <option value="" disabled>Escolha</option>
              <OpcoesCategoria />
            </select>
          </label>
          <label className="text-sm font-semibold">
            Cidade
            <select value={f.regiao} onChange={muda("regiao")} className={`${estiloCampo} mt-1`}>
              <option value="" disabled>Escolha</option>
              <OpcoesRegiao />
            </select>
          </label>
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-semibold">Tipo de oportunidade</legend>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {tiposOportunidade.map((t) => (
                <button
                  key={t.slug}
                  type="button"
                  aria-pressed={f.tipo === t.slug}
                  onClick={() => setF({ ...f, tipo: t.slug })}
                  className={`rounded-xl px-3 py-2 text-left ring-1 transition ${
                    f.tipo === t.slug ? "bg-limao-claro text-grafite ring-2 ring-limao-escuro" : "bg-white ring-linha hover:ring-grafite"
                  }`}
                >
                  <span className="block text-sm font-bold">{t.nome}</span>
                  <span className={`block text-xs ${f.tipo === t.slug ? "text-grafite/70" : "text-grafite/60"}`}>{t.ajuda}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="grid gap-3 rounded-2xl bg-nevoa p-4 ring-1 ring-linha sm:col-span-2 sm:grid-cols-2">
            <legend className="sr-only">Data e horário</legend>
            <label className="text-sm font-semibold">
              {f.tipo === "temporaria" || f.tipo === "fixa" ? "Começa em" : "Data"}
              <input type="date" min={hoje} disabled={f.dataFlexivel} value={f.dataInicio} onChange={muda("dataInicio")} className={`${estiloCampo} mt-1 disabled:opacity-40`} />
            </label>
            <label className="text-sm font-semibold">
              Até <span className="font-normal text-grafite/60">(se for mais de um dia)</span>
              <input type="date" min={f.dataInicio || hoje} disabled={f.dataFlexivel} value={f.dataFim} onChange={muda("dataFim")} className={`${estiloCampo} mt-1 disabled:opacity-40`} />
            </label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" checked={f.dataFlexivel} onChange={muda("dataFlexivel")} className="h-4 w-4 accent-grafite" />
              Data flexível (combino com a pessoa)
            </label>
            <label className="text-sm font-semibold">
              Começa às
              <input type="time" disabled={f.horarioACombinar} value={f.horaInicio} onChange={muda("horaInicio")} className={`${estiloCampo} mt-1 disabled:opacity-40`} />
            </label>
            <label className="text-sm font-semibold">
              Termina às <span className="font-normal text-grafite/60">(opcional)</span>
              <input type="time" disabled={f.horarioACombinar} value={f.horaFim} onChange={muda("horaFim")} className={`${estiloCampo} mt-1 disabled:opacity-40`} />
            </label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" checked={f.horarioACombinar} onChange={muda("horarioACombinar")} className="h-4 w-4 accent-grafite" />
              Horário a combinar
            </label>
            <label className="text-sm font-semibold sm:col-span-2">
              Detalhe do horário <span className="font-normal text-grafite/60">(opcional)</span>
              <input value={f.detalheHorario} maxLength={40} onChange={muda("detalheHorario")} placeholder="Ex.: 3 noites por semana" className={`${estiloCampo} mt-1`} />
            </label>
            <p className="text-xs text-grafite/60 sm:col-span-2">
              Vai aparecer assim: <b>{descreverQuando(agenda)}</b>
              {!f.dataFlexivel && f.dataInicio && f.dataInicio < hoje && <span className="ml-1 font-semibold text-red-700">A data já passou.</span>}
            </p>
          </fieldset>
          <label className="text-sm font-semibold">
            Pagamento (R$)
            <input inputMode="numeric" value={f.valor} onChange={muda("valor")} placeholder="Ex.: 150" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold">
            Por
            <select value={f.unidade} onChange={muda("unidade")} className={`${estiloCampo} mt-1`}>
              {["por diária", "por hora", "pelo evento", "por plantão", "por mês"].map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold sm:col-span-2">
            Descrição
            <textarea value={f.descricao} onChange={muda("descricao")} rows={4} placeholder="O que a pessoa vai fazer, o que precisa levar, como chegar…" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold sm:col-span-2">
            Requisitos <span className="font-normal text-grafite/60">(opcional)</span>
            <input value={f.requisitos} onChange={muda("requisitos")} placeholder="Ex.: experiência em eventos" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold sm:col-span-2">
            Seu WhatsApp
            <input inputMode="tel" value={f.zap} onChange={muda("zap")} placeholder="(61) 9 0000-0000" className={`${estiloCampo} mt-1`} />
          </label>
          {exigirCodigo && !entrarAntes && (
            <div className="sm:col-span-2">
              <ConfirmarTelefone telefone={f.zap} confirmado={zapConfirmado} onConfirmado={setZapConfirmado} />
            </div>
          )}
          <label className="flex items-start gap-3 text-sm sm:col-span-2">
            <input type="checkbox" checked={f.aceite} onChange={muda("aceite")} className="mt-1 h-4 w-4 accent-grafite" />
            <span>
              Aceito os <Link href="/termos" className="underline" target="_blank">Termos</Link>. A vaga é real, o valor informado é o
              que vou pagar, e não vou cobrar nada de quem se candidatar.
            </span>
          </label>
        </div>
        <button disabled={!valido || enviando} className={`${estiloBotao} mt-6 w-full sm:w-auto`}>
          {enviando ? "Publicando…" : entrarAntes ? "Entrar e publicar" : "Publicar de graça"}
        </button>
        <Falta itens={falta} />
        {entrarAntes && <p className="mt-2 text-sm text-grafite/60">Para publicar, entre com o Google ou com o seu e-mail. O que você preencheu fica guardado.</p>}
        {erro && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{erro}</p>}
      </Cartao>
    </form>
  );
}
