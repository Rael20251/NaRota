"use client";

import { useEffect, useRef, useState } from "react";
import { CORES, centralizar, colunasProfissao, type Coluna } from "@/lib/letreiro";
import { LetreiroAnimado } from "@/components/LetreiroAnimado";

/**
 * O letreiro da marca como um objeto 3D: a placa de destino do ônibus, com luz, reflexo e sombra.
 * Cai na tela, gira devagar, segue o dedo/mouse e troca de profissão acendendo os pontos da esquerda para a direita.
 * Ao rolar a página, sai girando. Só visual: não tem clique nem texto para leitor de tela.
 * Sem WebGL, mostra o letreiro plano de sempre. Com "reduzir movimento", fica parado.
 */
export function LetreiroTresD({ profissoes, className = "" }: { profissoes: string[]; className?: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [plano, setPlano] = useState(false);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    let parar = () => {};
    let vivo = true;

    (async () => {
      const teste = document.createElement("canvas");
      if (!teste.getContext("webgl2") && !teste.getContext("webgl")) {
        setPlano(true);
        return;
      }
      // Economia de dados ligada ou rede 2G: fica o letreiro plano, sem baixar o 3D.
      const rede = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      if (rede?.saveData || /2g$/.test(rede?.effectiveType ?? "")) {
        setPlano(true);
        return;
      }
      const THREE = await import("three");
      const { RoundedBoxGeometry } = await import("three/examples/jsm/geometries/RoundedBoxGeometry.js");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      if (!vivo) return;
      const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Painel de pontos desenhado num canvas e usado como textura do vidro.
      const telas = profissoes.map(colunasProfissao);
      const W = Math.max(...telas.map((c) => c.length)) + 8;
      const grades = telas.map((c) => centralizar(c, W));
      const H = 9;
      const tela = document.createElement("canvas");
      tela.width = 2048;
      tela.height = Math.round((2048 * H) / W);
      const g = tela.getContext("2d")!;
      const tex = new THREE.CanvasTexture(tela);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      let atual = 0;
      let antes: Coluna[] = grades[0];
      let varre = 1;
      const desenha = () => {
        const s = tela.width / W;
        g.fillStyle = "#0B0C0F";
        g.fillRect(0, 0, tela.width, tela.height);
        for (let x = 0; x < W; x++) {
          const col = x / W < varre ? grades[atual][x] : antes[x];
          for (let y = 0; y < 7; y++) {
            const aceso = col.bits[y];
            g.beginPath();
            g.arc(x * s + s / 2, (y + 1) * s + s / 2, s * 0.36, 0, Math.PI * 2);
            g.shadowBlur = aceso ? s * 0.9 : 0;
            g.shadowColor = col.cor;
            g.fillStyle = aceso ? col.cor : "#22262C";
            g.fill();
          }
        }
        g.shadowBlur = 0;
        tex.needsUpdate = true;
      };
      desenha();

      const tela3d = document.createElement("canvas");
      tela3d.setAttribute("aria-hidden", "true");
      tela3d.className = "absolute inset-0 h-full w-full";
      el.appendChild(tela3d);
      const r = new THREE.WebGLRenderer({ canvas: tela3d, antialias: true, alpha: true });
      r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      r.toneMapping = THREE.ACESFilmicToneMapping;
      const pmrem = new THREE.PMREMGenerator(r);
      const cena = new THREE.Scene();
      cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

      const placa = new THREE.Group();
      cena.add(placa);
      const L = 4.4, A = 0.78, P = 0.62;
      const vidroL = L - 0.26;
      const geos = [
        new RoundedBoxGeometry(L, A, P, 8, 0.16),
        new THREE.PlaneGeometry(vidroL, (vidroL * H) / W),
        new RoundedBoxGeometry(L * 0.94, 0.05, 0.05, 2, 0.02),
        new THREE.PlaneGeometry(6, 2.2),
      ];
      const mats = [
        new THREE.MeshPhysicalMaterial({ color: 0x15171b, metalness: 0.6, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15 }),
        new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }),
        new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.12, roughness: 0, clearcoat: 1, color: 0xffffff }),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(CORES.limao), toneMapped: false }),
      ];
      placa.add(new THREE.Mesh(geos[0], mats[0]));
      const vidro = new THREE.Mesh(geos[1], mats[1]);
      vidro.position.z = P / 2 + 0.002;
      placa.add(vidro);
      const reflexo = new THREE.Mesh(geos[1], mats[2]);
      reflexo.position.z = P / 2 + 0.006;
      placa.add(reflexo);
      const faixa = new THREE.Mesh(geos[2], mats[3]);
      faixa.position.set(0, -A / 2 - 0.015, P / 2 - 0.06);
      placa.add(faixa);
      const luz = new THREE.DirectionalLight(0xffffff, 2.2);
      luz.position.set(2, 6, 4);
      cena.add(luz, new THREE.AmbientLight(0xffffff, 0.4));
      const brilho = new THREE.PointLight(0xc6f432, 6, 6);
      brilho.position.set(0, -0.2, 1.4);
      placa.add(brilho);

      // Sombra macia no "chão": um degradê, sem custo de mapa de sombras.
      const sc = document.createElement("canvas");
      sc.width = sc.height = 256;
      const sg = sc.getContext("2d")!;
      const gr = sg.createRadialGradient(128, 128, 0, 128, 128, 120);
      gr.addColorStop(0, "rgba(14,15,18,.30)");
      gr.addColorStop(0.5, "rgba(14,15,18,.12)");
      gr.addColorStop(1, "rgba(14,15,18,0)");
      sg.fillStyle = gr;
      sg.fillRect(0, 0, 256, 256);
      const texSombra = new THREE.CanvasTexture(sc);
      const chao = new THREE.Mesh(geos[3], new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false }));
      chao.rotation.x = -Math.PI / 2;
      chao.position.y = -1.15;
      cena.add(chao);

      const ajusta = () => {
        const w = el.clientWidth, h = el.clientHeight;
        if (!w || !h) return;
        r.setSize(w, h, false);
        cam.aspect = w / h;
        // A placa ocupa ~86% da largura no celular e ~62% no computador, sem passar da altura.
        const fatia = w < 640 ? 0.86 : 0.5;
        const alt = 2 * Math.tan((cam.fov * Math.PI) / 360);
        const d = Math.max(L / (fatia * alt * cam.aspect), (A * 3.6) / alt);
        cam.position.set(0, 0.35, d);
        cam.lookAt(0, -0.15, 0);
        cam.updateProjectionMatrix();
      };
      ajusta();
      const ro = new ResizeObserver(ajusta);
      ro.observe(el);

      let mx = 0, my = 0;
      const mexe = (e: PointerEvent) => {
        mx = (e.clientX / window.innerWidth) * 2 - 1;
        my = (e.clientY / window.innerHeight) * 2 - 1;
      };
      window.addEventListener("pointermove", mexe, { passive: true });

      let visivel = true;
      const io = new IntersectionObserver(([e]) => (visivel = e.isIntersecting));
      io.observe(el);

      const t0 = performance.now();
      let troca = 0;
      let raf = 0;
      const quadro = (t: number) => {
        raf = requestAnimationFrame(quadro);
        if (!visivel || document.hidden) return;
        const s = (t - t0) / 1000;
        const ent = quieto ? 1 : Math.min(1, s / 1.4);
        const ez = 1 - Math.pow(1 - ent, 4);
        const rect = el.getBoundingClientRect();
        const rola = quieto ? 0 : Math.min(1, Math.max(0, -rect.top / Math.max(1, window.innerHeight)));
        const vai = quieto ? 0 : 1;
        placa.position.y = (1 - ez) * 3 + vai * Math.sin(s * 1.2) * 0.06 - rola * 1.2;
        placa.rotation.y = (1 - ez) * -1.6 + vai * (Math.sin(s * 0.5) * 0.32 + mx * 0.15) + rola * 1.2;
        placa.rotation.x = 0.12 + (1 - ez) * 0.6 + vai * my * 0.06 + rola * 0.5;
        placa.rotation.z = -0.05 + vai * Math.sin(s * 0.7) * 0.02;
        if (!quieto && s > 1.6 && s - troca > 2.4) {
          troca = s;
          antes = grades[atual];
          atual = (atual + 1) % grades.length;
          varre = 0;
        }
        if (varre < 1) {
          varre = Math.min(1, varre + 0.045);
          desenha();
        }
        r.render(cena, cam);
      };
      raf = requestAnimationFrame(quadro);

      parar = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("pointermove", mexe);
        geos.forEach((x) => x.dispose());
        mats.forEach((x) => x.dispose());
        tex.dispose();
        texSombra.dispose();
        pmrem.dispose();
        r.dispose();
        tela3d.remove();
      };
    })().catch(() => setPlano(true));

    return () => {
      vivo = false;
      parar();
    };
  }, [profissoes]);

  return (
    <div ref={caixa} className={`relative ${className}`} aria-hidden="true">
      {plano && (
        <div className="grid h-full place-items-center px-4">
          <LetreiroAnimado profissoes={profissoes} className="block h-auto w-full max-w-md" />
        </div>
      )}
    </div>
  );
}
