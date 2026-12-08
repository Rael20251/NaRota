"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * O "motor" de movimento do site, montado uma vez no layout.
 * As páginas (que rodam no servidor) só marcam os elementos com atributos:
 *   data-revela          sobe e aparece ao entrar na tela (filhos de data-revela-grupo entram em cascata)
 *   data-revela-texto    o texto sobe linha por linha, saindo de uma "máscara"
 *   data-contador="120"  o número conta de 0 até o valor
 *   data-paralaxe="0.2"  move mais devagar que a rolagem
 *   data-magnetico       o botão "puxa" na direção do mouse
 *   data-inclina         o cartão inclina em 3D e ganha um brilho que segue o mouse
 *   data-cursor="Ver"    o cursor grande mostra essa palavra
 *   data-letreiro        faixa que corre sem parar e acelera com a rolagem
 *   data-deslize="-30"   anda para o lado enquanto a página rola (em %)
 *   data-traco           linha que se desenha conforme a rolagem
 * Quem pede "reduzir movimento" vê tudo parado e no lugar. No celular (toque), nada de cursor, ímã ou inclinação.
 */
export function MovimentoGlobal() {
  const caminho = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  // Rolagem suave (só com mouse/trackpad; no toque o celular rola do jeito dele) e barra de progresso.
  useEffect(() => {
    const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const barra = document.getElementById("progresso-rolagem");
    const atualizaBarra = () => {
      if (!barra) return;
      const max = document.documentElement.scrollHeight - innerHeight;
      barra.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    };
    addEventListener("scroll", atualizaBarra, { passive: true });
    if (reduz) return () => removeEventListener("scroll", atualizaBarra);

    const lenis = new Lenis({
      lerp: 0.1,
      // Gavetas e menus abertos travam a página: aí a rolagem é deles.
      prevent: (no) => !!no.closest?.("[role=dialog], [data-lenis-prevent]"),
      virtualScroll: () => document.body.style.overflow !== "hidden",
    });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tique = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tique);
    gsap.ticker.lagSmoothing(0);
    return () => {
      removeEventListener("scroll", atualizaBarra);
      gsap.ticker.remove(tique);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Cursor próprio (só mouse).
  useEffect(() => {
    const fino = matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches;
    const anel = document.getElementById("cursor-anel");
    const ponto = document.getElementById("cursor-ponto");
    const rotulo = document.getElementById("cursor-rotulo");
    if (!fino || !anel || !ponto || !rotulo) return;
    const ax = gsap.quickTo(anel, "x", { duration: 0.45, ease: "power3" });
    const ay = gsap.quickTo(anel, "y", { duration: 0.45, ease: "power3" });
    const px = gsap.quickTo(ponto, "x", { duration: 0.08 });
    const py = gsap.quickTo(ponto, "y", { duration: 0.08 });
    const move = (e: PointerEvent) => {
      // Só aparece depois do primeiro movimento (senão fica parado no canto).
      if (e.pointerType !== "mouse") return;
      if (!document.documentElement.classList.contains("cursor-proprio")) {
        gsap.set([anel, ponto], { x: e.clientX, y: e.clientY });
        document.documentElement.classList.add("cursor-proprio");
      }
      ax(e.clientX); ay(e.clientY); px(e.clientX); py(e.clientY);
      const alvo = (e.target as Element | null)?.closest?.("a, button, select, input, textarea, label, [data-cursor]");
      const palavra = alvo?.getAttribute("data-cursor") ?? "";
      anel.dataset.estado = palavra ? "rotulo" : alvo ? "sobre" : "";
      rotulo.textContent = palavra;
    };
    const sai = () => gsap.to([anel, ponto], { autoAlpha: 0, duration: 0.2 });
    const entra = () => gsap.to([anel, ponto], { autoAlpha: 1, duration: 0.2 });
    addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", sai);
    document.addEventListener("pointerenter", entra);
    return () => {
      removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", sai);
      document.removeEventListener("pointerenter", entra);
      document.documentElement.classList.remove("cursor-proprio");
    };
  }, []);

  // Ao trocar de tela, volta ao topo na hora.
  useEffect(() => {
    lenisRef.current?.scrollTo(0, { immediate: true });
  }, [caminho]);

  return null;
}

/**
 * Efeitos da página. Fica DENTRO da página (no Pagina e no início), e não no layout,
 * para só mexer no HTML depois que a página inteira foi "hidratada" pelo React.
 */
export function MovimentoPagina() {
  useEffect(() => {
    const mm = gsap.matchMedia();
    const limpezas: (() => void)[] = [];

    mm.add(
      { anima: "(prefers-reduced-motion: no-preference)", fino: "(pointer: fine)" },
      (ctx) => {
        const { anima, fino } = ctx.conditions as { anima: boolean; fino: boolean };
        const todos = (s: string) => gsap.utils.toArray<HTMLElement>(s);

        if (!anima) {
          gsap.set("[data-revela], [data-revela-texto], [data-revela-grupo] > *", { clearProps: "all", autoAlpha: 1 });
          todos("[data-contador]").forEach((el) => (el.textContent = formata(Number(el.dataset.contador))));
          return;
        }

        // Entrada ao rolar.
        todos("[data-revela]").forEach((el) => {
          gsap.fromTo(el, { autoAlpha: 0, y: 36 }, {
            autoAlpha: 1, y: 0, duration: 1, ease: "expo.out", delay: Number(el.dataset.atraso ?? 0),
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
          });
        });
        todos("[data-revela-grupo]").forEach((g) => {
          gsap.fromTo(g.children, { autoAlpha: 0, y: 40, scale: 0.96 }, {
            autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: "expo.out", stagger: 0.07,
            scrollTrigger: { trigger: g, start: "top 90%", once: true },
          });
        });

        // Texto linha por linha (espera as fontes para medir as linhas certas).
        const textos = todos("[data-revela-texto]");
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
                  yPercent: 120, rotate: 4, duration: 1.1, ease: "expo.out", stagger: 0.04,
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
          const forca = Number(el.dataset.magnetico || 0.35);
          const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
          const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
          const move = (e: PointerEvent) => {
            const r = el.getBoundingClientRect();
            xTo((e.clientX - (r.left + r.width / 2)) * forca);
            yTo((e.clientY - (r.top + r.height / 2)) * forca);
          };
          const sai = () => { xTo(0); yTo(0); };
          el.addEventListener("pointermove", move);
          el.addEventListener("pointerleave", sai);
          limpezas.push(() => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", sai); });
        });

        // Inclinação 3D com brilho que segue o mouse (o brilho usa --mx/--my no CSS).
        todos("[data-inclina]").forEach((el) => {
          const rx = gsap.quickTo(el, "rotationX", { duration: 0.5, ease: "power3" });
          const ry = gsap.quickTo(el, "rotationY", { duration: 0.5, ease: "power3" });
          gsap.set(el, { transformPerspective: 900 });
          const move = (e: PointerEvent) => {
            const r = el.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width;
            const y = (e.clientY - r.top) / r.height;
            ry((x - 0.5) * 10);
            rx((0.5 - y) * 10);
            el.style.setProperty("--mx", `${x * 100}%`);
            el.style.setProperty("--my", `${y * 100}%`);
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
