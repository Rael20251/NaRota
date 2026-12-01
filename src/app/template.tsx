"use client";

import { useEffect } from "react";

// Uma cortina limão e grafite passa entre uma tela e outra. Na primeira carga não aparece (lá quem abre é a Abertura).
//
// A marca "já montou" só muda DEPOIS que a primeira tela termina de montar (no useEffect), e nunca durante o desenho.
// Antes ela mudava no meio do desenho: se a pessoa tocava num link enquanto a página ainda estava "acordando"
// (celular lento, 4G), o React desenhava de novo, já com a marca trocada, a cortina aparecia só no navegador
// e o HTML deixava de bater com o que veio do servidor (erro React #418).
let jaMontou = false;

export default function Transicao({ children }: { children: React.ReactNode }) {
  const mostrar = jaMontou;
  useEffect(() => {
    jaMontou = true;
  }, []);
  return (
    <>
      {mostrar && <div className="cortina" aria-hidden="true" />}
      {children}
    </>
  );
}
