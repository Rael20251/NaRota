"use client";

import { useEffect, useRef } from "react";

/** Numa fila de abas que desliza para o lado, traz a aba aberta para o meio da tela do celular. */
export function AbaVisivel({ aba }: { aba: string }) {
  const marca = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const faixa = marca.current?.parentElement;
    const ativa = faixa?.querySelector<HTMLElement>("[aria-current=page]");
    if (faixa && ativa) faixa.scrollLeft += ativa.getBoundingClientRect().left - faixa.getBoundingClientRect().left - (faixa.clientWidth - ativa.offsetWidth) / 2;
  }, [aba]);
  return <span ref={marca} hidden />;
}
