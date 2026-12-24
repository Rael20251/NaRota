"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * O "motor" de movimento do site, montado uma vez no layout. Sem biblioteca: só o navegador e o CSS (globals.css).
 * As páginas (que rodam no servidor) só marcam os elementos com atributos:
 *   data-revela          sobe e aparece ao entrar na tela (filhos de data-revela-grupo entram em cascata)
 *   data-revela-texto    o título sobe palavra por palavra, saindo de uma "máscara" (o texto dentro de <Palavras>)
 *   data-agora           junto dos dois acima: está no topo da tela, então anima só com CSS, antes do JavaScript chegar
 *   data-paralaxe="0.2"  move mais devagar que a rolagem
 *   data-magnetico       o botão "puxa" no máximo 5px na direção do mouse (só o CTA principal)
 *   data-inclina         o cartão inclina no máximo 3° (só UM cartão de destaque)
 *   data-holofote        grade de cartões: a borda do cartão acende em limão perto do mouse
 *   data-letreiro        faixa que corre sem parar e acelera com a rolagem
 *   data-cena            ganha a classe "viva" ao entrar na tela e roda a cena dela uma vez (.cena-* e .letreiro-acende no CSS)
 *   data-traco           linha que se desenha conforme a rolagem
 * Quem pede "reduzir movimento" vê tudo parado e no lugar. No celular (toque), nada de ímã, holofote ou inclinação.
 * Sem JavaScript, nada fica escondido: só o motor esconde, e só o que ainda está fora da tela.
 */
export function MovimentoGlobal() {
  // Barra de progresso, cabeçalho que encolhe e botão de voltar ao topo: tudo lê a mesma rolagem.
  useEffect(() => {
    const raiz = document.documentElement;
    const barra = document.getElementById("progresso-rolagem");
    let pedido = 0;
    const atualiza = () => {
      pedido = 0;
      const y = scrollY;
      const max = raiz.scrollHeight - innerHeight;
      if (barra) barra.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      raiz.classList.toggle("rolou", y > 24);
      // "Voltar ao topo" só depois de uma rolagem longa (mais de duas telas).
      raiz.classList.toggle("rolou-longe", y > innerHeight * 2);
    };
    const agenda = () => { if (!pedido) pedido = requestAnimationFrame(atualiza); };
    atualiza();
    addEventListener("scroll", agenda, { passive: true });
    addEventListener("resize", agenda, { passive: true });
    return () => {
      removeEventListener("scroll", agenda);
      removeEventListener("resize", agenda);
      cancelAnimationFrame(pedido);
    };
  }, []);

  // Holofote: um só ouvinte para o site inteiro (serve também para listas que mudam depois, como a busca).
  // Dentro de um [data-holofote], cada .cartao-profissao recebe a posição do mouse em --hx/--hy; o CSS acende a borda.
  useEffect(() => {
    const mq = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let atual: HTMLElement | null = null;
    let ultimo: PointerEvent | null = null;
    let pedido = 0;
    const pinta = () => {
      pedido = 0;
      if (!atual || !ultimo) return;
      atual.querySelectorAll<HTMLElement>(".cartao-profissao").forEach((c) => {
        const r = c.getBoundingClientRect();
        c.style.setProperty("--hx", `${ultimo!.clientX - r.left}px`);
        c.style.setProperty("--hy", `${ultimo!.clientY - r.top}px`);
      });
    };
    const troca = (g: HTMLElement | null) => {
      if (g === atual) return;
      atual?.classList.remove("holofote-ativo");
      atual = g;
      atual?.classList.add("holofote-ativo");
    };
    const move = (e: PointerEvent) => {
      if (!mq.matches || e.pointerType !== "mouse") return;
      troca(((e.target as Element | null)?.closest?.("[data-holofote]") as HTMLElement | null) ?? null);
      if (!atual) return;
      ultimo = e;
      if (!pedido) pedido = requestAnimationFrame(pinta);
    };
    const sai = () => troca(null);
    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", sai);
    return () => {
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", sai);
      cancelAnimationFrame(pedido);
    };
  }, []);

  // Rolagem suave SÓ nos links internos da página (#algo). A rolagem normal fica com o navegador/celular.
  useEffect(() => {
    const clique = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href^='#']") as HTMLAnchorElement | null;
      const id = link?.getAttribute("href")?.slice(1);
      if (!link || !id) return;
      const alvo = document.getElementById(decodeURIComponent(id));
      if (!alvo) return;
      e.preventDefault();
      const suave = matchMedia("(prefers-reduced-motion: no-preference)").matches;
      alvo.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
      history.pushState(null, "", `#${id}`);
      // Leva o foco junto (teclado e leitor de tela continuam dali), sem pular a tela de novo.
      if (!alvo.hasAttribute("tabindex") && !alvo.matches("a, button, input, select, textarea")) alvo.setAttribute("tabindex", "-1");
      alvo.focus({ preventScroll: true });
    };
    document.addEventListener("click", clique);
    return () => document.removeEventListener("click", clique);
  }, []);

  return null;
}

/**
 * Resposta ao toque: ao clicar num link do site, uma linha limão corre no topo até a página chegar.
 * As telas com loading.tsx trocam na hora, então ali ela nem chega a aparecer.
 */
export function LinhaCarregando() {
  const caminho = usePathname();
  useEffect(() => {
    document.documentElement.classList.remove("indo");
  }, [caminho]);
  useEffect(() => {
    let limite: ReturnType<typeof setTimeout> | undefined;
    const para = () => document.documentElement.classList.remove("indo");
    const clique = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      document.documentElement.classList.add("indo");
      clearTimeout(limite);
      limite = setTimeout(para, 10000);
    };
    document.addEventListener("click", clique);
    addEventListener("pageshow", para);
    return () => {
      clearTimeout(limite);
      document.removeEventListener("click", clique);
      removeEventListener("pageshow", para);
    };
  }, []);
  return <div id="linha-carregando" aria-hidden="true" />;
}

/** Botão discreto de voltar ao topo: aparece depois de uma rolagem longa (classe "rolou-longe" no html). */
export function VoltarTopo() {
  return (
    <button
      type="button"
      className="voltar-topo"
      aria-label="Voltar ao topo"
      onClick={() => {
        const suave = matchMedia("(prefers-reduced-motion: no-preference)").matches;
        scrollTo({ top: 0, behavior: suave ? "smooth" : "auto" });
      }}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 14 6-6 6 6" /></svg>
    </button>
  );
}

/**
 * Efeitos da página. Fica DENTRO da página (no Pagina e no início), e não no layout,
 * para só mexer no HTML depois que a página inteira foi "hidratada" pelo React.
 */
export function MovimentoPagina() {
  // Ao sair da primeira tela, marca o html: as próximas mostram de cara o que está no alto, sem animação de entrada.
  useLayoutEffect(
    () => () => {
      document.documentElement.classList.add("navegou");
    },
    [],
  );

  useEffect(() => {
    if (!matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    const limpezas = [revelar(), cenas(), rolagem(), letreiros()];
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) limpezas.push(mouse());
    return () => limpezas.forEach((f) => f());
  }, []);

  return null;
}

const todos = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
const limitar = (min: number, max: number, v: number) => Math.min(max, Math.max(min, v));

/** Esconde o que ainda está abaixo da tela e revela uma vez, quando chega. O que já está à vista não pisca. */
function revelar() {
  const grupos = new Map<Element, HTMLElement[]>();
  for (const el of todos("[data-revela]:not([data-agora]), [data-revela-texto]:not([data-agora])")) grupos.set(el, [el]);
  for (const g of todos("[data-revela-grupo]")) grupos.set(g, [...g.children] as HTMLElement[]);
  // Primeiro mede tudo, depois muda: alternar os dois faria o navegador recalcular a página a cada elemento.
  const fora = [...grupos].filter(([el]) => el.getBoundingClientRect().top > innerHeight * 0.92);
  const itens = fora.flatMap(([, els]) => els);
  itens.forEach((el) => el.classList.add("espera"));
  const io = new IntersectionObserver(
    (entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        grupos.get(e.target)!.forEach((el, i) => {
          el.style.setProperty("--atraso", `${i * 50}ms`);
          el.classList.replace("espera", "entra");
          // Terminou: tira a classe, para a animação não travar os efeitos de toque e mouse do elemento.
          if (!el.matches("[data-revela-texto]")) el.addEventListener("animationend", () => el.classList.remove("entra"), { once: true });
        });
      }
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  fora.forEach(([el]) => io.observe(el));
  return () => {
    io.disconnect();
    itens.forEach((el) => el.classList.remove("espera", "entra"));
  };
}

/** Cenas em miniatura: começam quando uma boa parte já está à vista, para a pessoa ver o movimento desde o início. */
function cenas() {
  const io = new IntersectionObserver(
    (es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.classList.add("viva");
    }),
    { threshold: 0.35 },
  );
  todos("[data-cena]").forEach((el) => io.observe(el));
  return () => io.disconnect();
}

/** Paralaxe e linha que se desenha: uma conta só por quadro, e só com o elemento na tela. */
function rolagem() {
  const itens = todos("[data-paralaxe], [data-traco]").map((el) => ({ el, pai: el.parentElement ?? el, forca: el.dataset.paralaxe ? Number(el.dataset.paralaxe) : null }));
  if (!itens.length) return () => {};
  let pedido = 0;
  const pinta = () => {
    pedido = 0;
    const caixas = itens.map((i) => i.pai.getBoundingClientRect());
    itens.forEach(({ el, forca }, i) => {
      const r = caixas[i];
      if (forca !== null) {
        if (r.bottom < 0 || r.top > innerHeight) return;
        el.style.transform = `translateY(${(-100 * forca * limitar(0, 1, (innerHeight - r.top) / (innerHeight + r.height))).toFixed(2)}%)`;
      } else {
        // Começa quando o topo passa de 70% da tela e termina quando o fim chega a 60%.
        el.style.transform = `scaleY(${limitar(0, 1, (innerHeight * 0.7 - r.top) / (r.height + innerHeight * 0.1)).toFixed(3)})`;
      }
    });
  };
  const agenda = () => { if (!pedido) pedido = requestAnimationFrame(pinta); };
  pinta();
  addEventListener("scroll", agenda, { passive: true });
  addEventListener("resize", agenda, { passive: true });
  return () => {
    cancelAnimationFrame(pedido);
    removeEventListener("scroll", agenda);
    removeEventListener("resize", agenda);
  };
}

/** Faixas que correm sem parar, aceleram com a velocidade da rolagem e acompanham a direção dela. Param fora da tela. */
function letreiros() {
  const faixas = todos("[data-letreiro]").map((el) => {
    // Velocidade fixa em pixels por segundo (devagar o bastante para ler cada nome), seja qual for o tamanho da lista.
    const duration = Math.max(20, el.scrollWidth / 2 / 60) * 1000;
    const quadros = [{ transform: "translateX(0)" }, { transform: "translateX(-50%)" }];
    const anim = el.animate(el.dataset.letreiro === "volta" ? quadros.reverse() : quadros, { duration, iterations: Infinity });
    // Começa bem à frente, para poder andar para trás sem chegar ao início.
    anim.currentTime = duration * 1000;
    return { el, anim };
  });
  if (!faixas.length) return () => {};
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const f = faixas.find((x) => x.el.parentElement === e.target);
    if (e.isIntersecting) f?.anim.play();
    else f?.anim.pause();
  }));
  faixas.forEach((f) => io.observe(f.el.parentElement!));
  let y = scrollY, t = performance.now(), alvo = 1, ritmo = 1, pedido = 0;
  const passo = () => {
    pedido = 0;
    // Depois do empurrão da rolagem, volta aos poucos ao passo normal.
    alvo += (Math.sign(alvo) - alvo) * 0.04;
    ritmo += (alvo - ritmo) * 0.12;
    faixas.forEach((f) => (f.anim.playbackRate = ritmo));
    if (Math.abs(ritmo - Math.sign(alvo)) > 0.01) pedido = requestAnimationFrame(passo);
  };
  const rolou = () => {
    const agora = performance.now();
    const v = ((scrollY - y) / Math.max(16, agora - t)) * 1000;
    y = scrollY;
    t = agora;
    if (!v) return;
    alvo = Math.sign(v) * (1 + Math.min(1.5, Math.abs(v) / 600));
    if (!pedido) pedido = requestAnimationFrame(passo);
  };
  addEventListener("scroll", rolou, { passive: true });
  return () => {
    removeEventListener("scroll", rolou);
    cancelAnimationFrame(pedido);
    io.disconnect();
    faixas.forEach((f) => f.anim.cancel());
  };
}

/** Ímã do botão principal (até 5px) e inclinação do cartão de destaque (até 3°). A maciez vem da transição no CSS. */
function mouse() {
  const limpezas: (() => void)[] = [];
  const segue = (el: HTMLElement, transform: (dx: number, dy: number) => string) => {
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.transform = transform(limitar(-1, 1, ((e.clientX - r.left) / r.width) * 2 - 1), limitar(-1, 1, ((e.clientY - r.top) / r.height) * 2 - 1));
    };
    const sai = () => { el.style.transform = ""; };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", sai);
    limpezas.push(() => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", sai); });
  };
  todos("[data-magnetico]").forEach((el) => {
    const max = Math.min(6, Number(el.dataset.magnetico || 5));
    segue(el, (x, y) => `translate(${(x * max).toFixed(1)}px, ${(y * max).toFixed(1)}px)`);
  });
  todos("[data-inclina]").forEach((el) => segue(el, (x, y) => `perspective(1400px) rotateX(${(-y * 3).toFixed(2)}deg) rotateY(${(x * 3).toFixed(2)}deg)`));
  return () => limpezas.forEach((f) => f());
}
