"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * O "motor" de movimento do site, montado uma vez no layout.
 * As páginas (que rodam no servidor) só marcam os elementos com atributos:
 *   data-revela          sobe e aparece ao entrar na tela (filhos de data-revela-grupo entram em cascata)
 *   data-revela-texto    o texto sobe linha por linha, saindo de uma "máscara"
 *   data-contador="120"  o número conta de 0 até o valor
 *   data-paralaxe="0.2"  move mais devagar que a rolagem
 *   data-magnetico       o botão "puxa" no máximo 5px na direção do mouse (só o CTA principal)
 *   data-inclina         o cartão inclina no máximo 3° (só UM cartão de destaque)
 *   data-holofote        grade de cartões: a borda do cartão acende em limão perto do mouse
 *   data-letreiro        faixa que corre sem parar e acelera com a rolagem
 *   data-deslize="-30"   anda para o lado enquanto a página rola (em %)
 *   data-traco           linha que se desenha conforme a rolagem
 * Quem pede "reduzir movimento" vê tudo parado e no lugar. No celular (toque), nada de ímã, holofote ou inclinação.
 * Sem JavaScript, nada fica escondido: os estados "antes" só existem quando o GSAP roda.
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
  useLayoutEffect(() => () => document.documentElement.classList.add("navegou"), []);

  useEffect(() => {
    const mm = gsap.matchMedia();
    const limpezas: (() => void)[] = [];

    mm.add(
      { anima: "(prefers-reduced-motion: no-preference)", fino: "(hover: hover) and (pointer: fine)" },
      (ctx) => {
        const { anima, fino } = ctx.conditions as { anima: boolean; fino: boolean };
        const todos = (s: string) => gsap.utils.toArray<HTMLElement>(s);
        const navegou = document.documentElement.classList.contains("navegou");
        /** Já está na tela numa troca de página: aparece pronto, na hora. */
        const semEntrada = (el: Element) => navegou && el.getBoundingClientRect().top < innerHeight;

        if (!anima) {
          gsap.set("[data-revela], [data-revela-texto], [data-revela-grupo] > *", { clearProps: "all", autoAlpha: 1 });
          todos("[data-contador]").forEach((el) => (el.textContent = formata(Number(el.dataset.contador))));
          return;
        }

        // Entrada ao rolar.
        todos("[data-revela]").forEach((el) => {
          if (semEntrada(el)) return;
          gsap.fromTo(el, { autoAlpha: 0, y: 14 }, {
            autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out", delay: Number(el.dataset.atraso ?? 0),
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
          });
        });
        todos("[data-revela-grupo]").forEach((g) => {
          if (semEntrada(g)) return;
          gsap.fromTo(g.children, { autoAlpha: 0, y: 14 }, {
            autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out", stagger: 0.05,
            scrollTrigger: { trigger: g, start: "top 90%", once: true },
          });
        });

        // Texto linha por linha (espera as fontes para medir as linhas certas).
        const textos = todos("[data-revela-texto]").filter((el) => !semEntrada(el));
        document.fonts.ready.then(() => {
          textos.forEach((el) => {
            if (!el.isConnected) return;
            const s = SplitText.create(el, {
              type: "lines,words",
              mask: "lines",
              autoSplit: true,
              linesClass: "linha-dividida",
              onSplit: (self) => {
                gsap.set(el, { autoAlpha: 1 });
                return gsap.from(self.words, {
                  yPercent: 130, duration: 0.6, ease: "power3.out", stagger: 0.03,
                  delay: Number(el.dataset.atraso ?? 0),
                  scrollTrigger: { trigger: el, start: "top 92%", once: true },
                });
              },
            });
            limpezas.push(() => s.revert());
          });
          ScrollTrigger.refresh();
        });

        // Números que contam.
        todos("[data-contador]").forEach((el) => {
          const alvo = { v: 0 };
          gsap.to(alvo, {
            v: Number(el.dataset.contador), duration: 2, ease: "power3.out",
            onUpdate: () => (el.textContent = formata(Math.round(alvo.v))),
            scrollTrigger: { trigger: el, start: "top 95%", once: true },
          });
        });

        // Paralaxe e deslizes ligados à rolagem.
        todos("[data-paralaxe]").forEach((el) => {
          gsap.to(el, {
            yPercent: -100 * Number(el.dataset.paralaxe), ease: "none",
            scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true },
          });
        });
        todos("[data-deslize]").forEach((el) => {
          gsap.fromTo(el, { xPercent: 0 }, {
            xPercent: Number(el.dataset.deslize), ease: "none",
            scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: 0.6 },
          });
        });
        todos("[data-traco]").forEach((el) => {
          gsap.fromTo(el, { scaleY: 0 }, {
            scaleY: 1, ease: "none", transformOrigin: "top",
            scrollTrigger: { trigger: el.parentElement ?? el, start: "top 70%", end: "bottom 60%", scrub: true },
          });
        });

        // Letreiros infinitos que aceleram (e invertem) com a velocidade da rolagem.
        todos("[data-letreiro]").forEach((faixa) => {
          const dir = faixa.dataset.letreiro === "volta" ? 1 : -1;
          // Velocidade fixa em pixels por segundo (devagar o bastante para ler cada nome), seja qual for o tamanho da lista.
          const duracao = Math.max(20, faixa.scrollWidth / 2 / 60);
          const tl = gsap.fromTo(faixa, { xPercent: dir < 0 ? 0 : -50 }, { xPercent: dir < 0 ? -50 : 0, duration: duracao, ease: "none", repeat: -1 });
          const st = ScrollTrigger.create({
            onUpdate: (self) => {
              const v = gsap.utils.clamp(-1.5, 1.5, self.getVelocity() / 600);
              gsap.to(tl, { timeScale: (self.direction || 1) * (1 + Math.abs(v)), duration: 0.3, overwrite: true });
              gsap.to(tl, { timeScale: self.direction || 1, duration: 1.2, delay: 0.3, ease: "power2.out" });
            },
          });
          limpezas.push(() => st.kill());
        });

        if (!fino) return;

        // Ímã: o botão vem um pouco na direção do mouse e volta com mola.
        todos("[data-magnetico]").forEach((el) => {
          // Bem sutil: no máximo 5px, seja qual for o tamanho do botão.
          const max = Math.min(6, Number(el.dataset.magnetico || 5));
          const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out" });
          const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out" });
          const move = (e: PointerEvent) => {
            const r = el.getBoundingClientRect();
            const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
            const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
            xTo(gsap.utils.clamp(-1, 1, dx) * max);
            yTo(gsap.utils.clamp(-1, 1, dy) * max);
          };
          const sai = () => { xTo(0); yTo(0); };
          el.addEventListener("pointermove", move);
          el.addEventListener("pointerleave", sai);
          limpezas.push(() => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", sai); });
        });

        // Inclinação 3D bem leve (máx. 3°), só no cartão de destaque.
        todos("[data-inclina]").forEach((el) => {
          const rx = gsap.quickTo(el, "rotationX", { duration: 0.6, ease: "power3" });
          const ry = gsap.quickTo(el, "rotationY", { duration: 0.6, ease: "power3" });
          gsap.set(el, { transformPerspective: 1400 });
          const move = (e: PointerEvent) => {
            const r = el.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width;
            const y = (e.clientY - r.top) / r.height;
            ry((x - 0.5) * 6);
            rx((0.5 - y) * 6);
          };
          const sai = () => { rx(0); ry(0); };
          el.addEventListener("pointermove", move);
          el.addEventListener("pointerleave", sai);
          limpezas.push(() => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", sai); });
        });

        // Elementos que "flutuam" com o mouse dentro de uma área (ícones do topo).
        todos("[data-flutua-area]").forEach((area) => {
          const itens = gsap.utils.toArray<HTMLElement>("[data-flutua]", area).map((el) => ({
            f: Number(el.dataset.flutua),
            x: gsap.quickTo(el, "x", { duration: 1.2, ease: "power3" }),
            y: gsap.quickTo(el, "y", { duration: 1.2, ease: "power3" }),
          }));
          const move = (e: PointerEvent) => {
            const r = area.getBoundingClientRect();
            const dx = (e.clientX - r.left) / r.width - 0.5;
            const dy = (e.clientY - r.top) / r.height - 0.5;
            itens.forEach((i) => { i.x(dx * 60 * i.f); i.y(dy * 60 * i.f); });
          };
          area.addEventListener("pointermove", move);
          limpezas.push(() => area.removeEventListener("pointermove", move));
        });
      },
    );

    // Recalcula as posições quando imagens e fontes terminam de carregar.
    const id = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => {
      clearTimeout(id);
      limpezas.forEach((f) => f());
      mm.revert();
    };
  }, []);

  return null;
}

function formata(n: number) {
  return n.toLocaleString("pt-BR");
}
