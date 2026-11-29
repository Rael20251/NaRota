"use client";

// Uma cortina limão e grafite passa entre uma tela e outra. Na primeira carga não aparece (lá quem abre é a Abertura).
let primeira = true;

export default function Transicao({ children }: { children: React.ReactNode }) {
  // No servidor nunca mostra; no navegador, só a partir da segunda tela.
  const noNavegador = typeof window !== "undefined";
  const mostrar = noNavegador && !primeira;
  if (noNavegador) primeira = false;
  return (
    <>
      {mostrar && <div className="cortina" aria-hidden="true" />}
      {children}
    </>
  );
}
