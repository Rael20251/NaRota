import limites from "./limites.json";

/**
 * De um ponto do GPS para a cidade do catálogo (src/lib/catalogo.ts). Roda só no aparelho da pessoa:
 * a coordenada nunca vai para o servidor. Este arquivo é pesado (limites das cidades), então só é
 * baixado quando a pessoa toca em "Usar minha localização" (ver UsarLocalizacao.tsx).
 *
 * limites.json: contornos simplificados das regiões administrativas do DF (base oficial de 33 RAs) e dos
 * municípios do Entorno (malha do IBGE). Cada contorno é uma lista [longitude, latitude, longitude, latitude, ...].
 */
const LIMITES = limites as Record<string, number[][]>;

type Ponto = { lat: number; lon: number };

/** O Plano Piloto é uma região só no mapa oficial; no NaRota são três bairros. Vale o centro mais perto. */
const PLANO_PILOTO: Record<string, Ponto[]> = {
  "asa-sul": [{ lat: -15.803, lon: -47.892 }, { lat: -15.815, lon: -47.902 }, { lat: -15.829, lon: -47.921 }],
  "asa-norte": [{ lat: -15.782, lon: -47.883 }, { lat: -15.766, lon: -47.879 }, { lat: -15.747, lon: -47.886 }],
  noroeste: [{ lat: -15.744, lon: -47.91 }],
};

/** Regiões novas, ainda dentro de outra no mapa oficial: retângulo aproximado da área urbana. */
const NOVAS = [
  { slug: "arapoanga", dentroDe: "planaltina", oeste: -47.676, leste: -47.63, sul: -15.677, norte: -15.63 },
  { slug: "agua-quente", dentroDe: "recanto-das-emas", oeste: -48.254, leste: -48.211, sul: -15.9585, norte: -15.9295 },
];

/** Folga para quem está em cima da divisa (os contornos são simplificados). */
const FOLGA_KM = 2;

const KM_POR_GRAU = 111.32;
const COS = Math.cos((15.8 * Math.PI) / 180);
const km = (a: Ponto, b: Ponto) => Math.hypot((a.lat - b.lat) * KM_POR_GRAU, (a.lon - b.lon) * KM_POR_GRAU * COS);

function dentro(p: Ponto, c: number[]) {
  let d = false;
  for (let i = 0, j = c.length - 2; i < c.length; j = i, i += 2) {
    const [xi, yi, xj, yj] = [c[i], c[i + 1], c[j], c[j + 1]];
    if (yi > p.lat !== yj > p.lat && p.lon < ((xj - xi) * (p.lat - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}

/** Distância até a linha do contorno, em km. */
function distancia(p: Ponto, c: number[]) {
  let menor = Infinity;
  for (let i = 0, j = c.length - 2; i < c.length; j = i, i += 2) {
    const ax = (c[j] - p.lon) * KM_POR_GRAU * COS, ay = (c[j + 1] - p.lat) * KM_POR_GRAU;
    const bx = (c[i] - p.lon) * KM_POR_GRAU * COS, by = (c[i + 1] - p.lat) * KM_POR_GRAU;
    const dx = bx - ax, dy = by - ay;
    const t = dx || dy ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy))) : 0;
    menor = Math.min(menor, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return menor;
}

/** Slug da cidade onde o ponto está, ou null se for fora do DF e do Entorno. */
export function regiaoDoPonto(lat: number, lon: number): string | null {
  const p = { lat, lon };
  let achada = Object.keys(LIMITES).find((s) => LIMITES[s].some((c) => dentro(p, c))) ?? null;
  if (!achada) {
    let menor = FOLGA_KM;
    for (const s of Object.keys(LIMITES))
      for (const c of LIMITES[s]) {
        const d = distancia(p, c);
        if (d < menor) [menor, achada] = [d, s];
      }
  }
  if (achada === "plano-piloto") {
    const perto = (s: string) => Math.min(...PLANO_PILOTO[s].map((c) => km(p, c)));
    return Object.keys(PLANO_PILOTO).sort((a, b) => perto(a) - perto(b))[0];
  }
  const nova = NOVAS.find((n) => n.dentroDe === achada && lon >= n.oeste && lon <= n.leste && lat >= n.sul && lat <= n.norte);
  return nova?.slug ?? achada;
}
