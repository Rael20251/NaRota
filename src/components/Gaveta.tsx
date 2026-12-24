"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Painel que sobe do pé da tela (no computador, aparece no centro como janela).
 * Fecha com Esc, no X, tocando fora ou puxando a alça para baixo (no celular).
 * Ao fechar, desce com o mesmo movimento com que subiu, em vez de sumir de repente.
 * O Tab fica preso dentro dela, e ao fechar o foco volta para o botão que a abriu.
 */
export function Gaveta({ aberta, fechar, titulo, children }: { aberta: boolean; fechar: () => void; titulo: string; children: React.ReactNode }) {
  const painel = useRef<HTMLDivElement>(null);
  // Guardado numa ref: quem usa a gaveta costuma passar uma função nova a cada desenho,
  // e isso não pode reiniciar o foco (antes, digitar num campo da gaveta fazia o foco pular).
  const fecharRef = useRef(fechar);
  useEffect(() => {
    fecharRef.current = fechar;
  }, [fechar]);

  // Continua na tela enquanto a animação de saída roda.
  const [montada, setMontada] = useState(aberta);
  const [saindo, setSaindo] = useState(false);
  if (aberta && (!montada || saindo)) {
    setMontada(true);
    setSaindo(false);
  } else if (!aberta && montada && !saindo) {
    setSaindo(true);
  }

  // Tira da tela quando a saída termina (com garantia, caso o evento da animação não chegue).
  useEffect(() => {
    if (!saindo) return;
    const id = setTimeout(() => setMontada(false), 320);
    return () => clearTimeout(id);
  }, [saindo]);

  // Trava a página, prende o Tab e devolve o foco ao fechar.
  useEffect(() => {
    if (!aberta) return;
    const antes = document.activeElement as HTMLElement | null;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        fecharRef.current();
        return;
      }
      if (e.key !== "Tab" || !painel.current) return;
      const itens = Array.from(painel.current.querySelectorAll<HTMLElement>(FOCAVEIS)).filter((el) => el.offsetParent !== null);
      if (!itens.length) return e.preventDefault();
      const primeiro = itens[0];
      const ultimo = itens[itens.length - 1];
      const atual = document.activeElement;
      if (e.shiftKey && (atual === primeiro || atual === painel.current)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && atual === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    };
    document.addEventListener("keydown", tecla);
    // Sem a barra de rolagem a página "anda" para o lado no computador: compensa com a mesma largura.
    const barra = innerWidth - document.documentElement.clientWidth;
    const corpo = document.body.style;
    const antigo = { overflow: corpo.overflow, paddingRight: corpo.paddingRight };
    corpo.overflow = "hidden";
    if (barra > 0) corpo.paddingRight = `${barra}px`;
    painel.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("keydown", tecla);
      corpo.overflow = antigo.overflow;
      corpo.paddingRight = antigo.paddingRight;
      antes?.focus?.({ preventScroll: true });
    };
  }, [aberta]);

  // Puxar a alça para baixo fecha (só no toque). O painel acompanha o dedo.
  const arrasto = useRef<{ y: number; t: number; dy: number } | null>(null);
  const comeca = (e: React.PointerEvent) => {
    // No X o toque é um clique normal, não um arrasto.
    if (e.pointerType === "mouse" || !painel.current || (e.target as Element).closest("button")) return;
    arrasto.current = { y: e.clientY, t: e.timeStamp, dy: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    painel.current.style.transition = "none";
  };
  const move = (e: React.PointerEvent) => {
    const a = arrasto.current;
    if (!a || !painel.current) return;
    // Para cima resiste (anda só um pouco); para baixo segue o dedo.
    const dy = e.clientY - a.y;
    a.dy = dy > 0 ? dy : dy / 6;
    painel.current.style.transform = `translateY(${a.dy}px)`;
  };
  const solta = (e: React.PointerEvent) => {
    const a = arrasto.current;
    const el = painel.current;
    arrasto.current = null;
    if (!a || !el) return;
    const velocidade = a.dy / Math.max(1, e.timeStamp - a.t);
    if (a.dy > 110 || (a.dy > 30 && velocidade > 0.6)) {
      // A saída continua de onde o dedo largou.
      el.style.setProperty("--arrasto", `${a.dy}px`);
      el.style.transform = "";
      el.style.transition = "";
      fecharRef.current();
    } else {
      el.style.transition = "transform .35s cubic-bezier(.34,1.56,.64,1)";
      el.style.transform = "";
    }
  };

  if (!montada) return null;
  return (
    <div className={`fixed inset-0 z-50 flex items-end justify-center sm:items-center ${saindo ? "gaveta-saindo pointer-events-none" : ""}`}>
      <button type="button" tabIndex={-1} aria-label="Fechar" onClick={fechar} className="gaveta-fundo absolute inset-0 bg-grafite/40 backdrop-blur-[2px]" />
      <div
        ref={painel}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        onAnimationEnd={(e) => e.target === e.currentTarget && saindo && setMontada(false)}
        className="gaveta-painel relative max-h-[85vh] w-full overflow-y-auto overscroll-contain rounded-t-[28px] bg-white px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-1 shadow-flutua outline-none sm:max-w-lg sm:rounded-[28px] sm:pb-5 sm:pt-3"
      >
        {/* Alça e título: a área que se puxa para fechar. */}
        <div onPointerDown={comeca} onPointerMove={move} onPointerUp={solta} onPointerCancel={solta} className="sticky top-0 z-10 -mx-5 mb-2 touch-none bg-white px-5 pt-2 sm:static sm:touch-auto">
          <span aria-hidden="true" className="mx-auto mb-2 block h-1 w-10 rounded-full bg-linha sm:hidden" />
          <div className="flex items-center justify-between pb-2">
            <h2 className="titulo-cartao">{titulo}</h2>
            <button type="button" onClick={fechar} aria-label="Fechar" className="toque grid h-11 w-11 place-items-center rounded-full bg-nevoa hover:bg-linha">
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
