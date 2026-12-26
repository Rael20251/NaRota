"use client";

import { LocateFixed } from "lucide-react";
import { useState } from "react";
import { nomeRegiao } from "@/lib/catalogo";
import { estiloBotaoClaro } from "./ui";

type Estado = { tipo: "inicio" | "buscando" | "fora" | "negado" | "falhou" } | { tipo: "achou"; slug: string };

/** Acima disto o aparelho está só chutando pela internet, não pelo GPS. */
const PRECISAO_MAXIMA_M = 5000;

/**
 * Botão "Usar minha localização": só pede a permissão depois do toque. A conta é feita no aparelho e só a cidade
 * sai daqui. Se a pessoa negar ou não der certo, ela escolhe a cidade na lista logo abaixo.
 */
export function UsarLocalizacao({ aoAchar }: { aoAchar: (slug: string) => void }) {
  const [estado, setEstado] = useState<Estado>({ tipo: "inicio" });

  async function localizar() {
    if (!("geolocation" in navigator)) return setEstado({ tipo: "falhou" });
    setEstado({ tipo: "buscando" });
    // O mapa das cidades baixa enquanto o aparelho procura a posição.
    const mapa = import("@/lib/onde");
    mapa.catch(() => {});
    try {
      const pos = await new Promise<GeolocationPosition>((ok, erro) =>
        navigator.geolocation.getCurrentPosition(ok, erro, { enableHighAccuracy: true, timeout: 15_000, maximumAge: 5 * 60_000 }),
      );
      if (pos.coords.accuracy > PRECISAO_MAXIMA_M) return setEstado({ tipo: "falhou" });
      const slug = (await mapa).regiaoDoPonto(pos.coords.latitude, pos.coords.longitude);
      if (!slug) return setEstado({ tipo: "fora" });
      aoAchar(slug);
      setEstado({ tipo: "achou", slug });
    } catch (e) {
      setEstado({ tipo: (e as GeolocationPositionError)?.code === 1 ? "negado" : "falhou" });
    }
  }

  const recado = {
    inicio: "Serve só para marcar a sua cidade. Não guardamos o lugar exato.",
    buscando: "Se o celular perguntar, toque em Permitir.",
    fora: "Você parece estar fora do DF e do Entorno. Se você atende aqui, escolha a cidade na lista.",
    negado: "Sem problema: escolha a sua cidade na lista.",
    falhou: "Não deu para achar a sua localização. Escolha a sua cidade na lista.",
  };

  return (
    <div className="mt-2">
      <button type="button" onClick={localizar} disabled={estado.tipo === "buscando"} className={`${estiloBotaoClaro} w-full gap-2`}>
        <LocateFixed aria-hidden="true" className="h-5 w-5" />
        {estado.tipo === "buscando" ? "Procurando…" : "Usar minha localização"}
      </button>
      <p role="status" className="mt-2 text-sm text-grafite/60">
        {estado.tipo === "achou" ? (
          <>
            Marcamos <b className="text-grafite">{nomeRegiao(estado.slug)}</b>. Se não for aí, toque no nome para tirar. Pode marcar outras cidades também.
          </>
        ) : (
          recado[estado.tipo]
        )}
      </p>
    </div>
  );
}
