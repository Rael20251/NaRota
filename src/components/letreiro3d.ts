import { ACESFilmicToneMapping, AmbientLight, CanvasTexture, Color, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PMREMGenerator, PerspectiveCamera, PlaneGeometry, PointLight, SRGBColorSpace, Scene, WebGLRenderer } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CORES, centralizar, colunasProfissao, type Coluna } from "@/lib/letreiro";

/**
 * Monta o letreiro 3D dentro de `el` e devolve a função que desmonta tudo.
 * Fica num arquivo separado, baixado só depois da página pronta: os nomes importados um a um deixam de fora o resto da biblioteca.
 */
export function montarLetreiro(el: HTMLElement, profissoes: string[], aoAparecer: () => void) {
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
  const tex = new CanvasTexture(tela);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  let atual = 0;
  let antes: Coluna[] = grades[0];
  let varre = 1;
  const s = tela.width / W;
  // O brilho dos pontos é caro de desenhar: cada profissão é pintada uma vez só, e a troca apenas cola os pedaços prontos.
  const pintadas = new Map<Coluna[], HTMLCanvasElement>();
  const pintar = (grade: Coluna[]) => {
    const pronta = pintadas.get(grade);
    if (pronta) return pronta;
    const c = document.createElement("canvas");
    c.width = tela.width;
    c.height = tela.height;
    const p = c.getContext("2d")!;
    p.fillStyle = "#0B0C0F";
    p.fillRect(0, 0, c.width, c.height);
    grade.forEach((col, x) => {
      for (let y = 0; y < 7; y++) {
        const aceso = col.bits[y];
        p.beginPath();
        p.arc(x * s + s / 2, (y + 1) * s + s / 2, s * 0.36, 0, Math.PI * 2);
        p.shadowBlur = aceso ? s * 0.9 : 0;
        p.shadowColor = col.cor;
        p.fillStyle = aceso ? col.cor : "#22262C";
        p.fill();
      }
    });
    pintadas.set(grade, c);
    return c;
  };
  const desenha = () => {
    g.drawImage(pintar(antes), 0, 0);
    const corte = Math.round(varre * W) * s;
    if (corte > 0) g.drawImage(pintar(grades[atual]), 0, 0, corte, tela.height, 0, 0, corte, tela.height);
    tex.needsUpdate = true;
  };
  desenha();

  const tela3d = document.createElement("canvas");
  tela3d.setAttribute("aria-hidden", "true");
  tela3d.className = "absolute inset-0 h-full w-full";
  el.appendChild(tela3d);
  const r = new WebGLRenderer({ canvas: tela3d, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  r.toneMapping = ACESFilmicToneMapping;
  const pmrem = new PMREMGenerator(r);
  const cena = new Scene();
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new PerspectiveCamera(30, 1, 0.1, 100);

  const placa = new Group();
  cena.add(placa);
  const L = 4.4, A = 0.78, P = 0.62;
  const vidroL = L - 0.26;
  const geos = [
    new RoundedBoxGeometry(L, A, P, 8, 0.16),
    new PlaneGeometry(vidroL, (vidroL * H) / W),
    new RoundedBoxGeometry(L * 0.94, 0.05, 0.05, 2, 0.02),
    new PlaneGeometry(6, 2.2),
  ];
  const mats = [
    new MeshPhysicalMaterial({ color: 0x15171b, metalness: 0.6, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15 }),
    new MeshBasicMaterial({ map: tex, toneMapped: false }),
    new MeshPhysicalMaterial({ transparent: true, opacity: 0.12, roughness: 0, clearcoat: 1, color: 0xffffff }),
    new MeshBasicMaterial({ color: new Color(CORES.limao), toneMapped: false }),
  ];
  placa.add(new Mesh(geos[0], mats[0]));
  const vidro = new Mesh(geos[1], mats[1]);
  vidro.position.z = P / 2 + 0.002;
  placa.add(vidro);
  const reflexo = new Mesh(geos[1], mats[2]);
  reflexo.position.z = P / 2 + 0.006;
  placa.add(reflexo);
  const faixa = new Mesh(geos[2], mats[3]);
  faixa.position.set(0, -A / 2 - 0.015, P / 2 - 0.06);
  placa.add(faixa);
  const luz = new DirectionalLight(0xffffff, 2.2);
  luz.position.set(2, 6, 4);
  cena.add(luz, new AmbientLight(0xffffff, 0.4));
  const brilho = new PointLight(0xc6f432, 6, 6);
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
  const texSombra = new CanvasTexture(sc);
  const chao = new Mesh(geos[3], new MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false }));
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
  let quadros = 0, soma = 0, anterior = 0;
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
    if (quadros++ === 0) aoAparecer();
    // Aparelho sem folga (média acima de 28 ms por quadro): menos pontos por tela, e o movimento fica liso.
    if (anterior && t - anterior < 500) soma += t - anterior;
    anterior = t;
    if (quadros === 60 && soma / 60 > 28) {
      r.setPixelRatio(1);
      ajusta();
    }
  };
  raf = requestAnimationFrame(quadro);

  return () => {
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
}
