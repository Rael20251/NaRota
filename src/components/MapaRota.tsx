import { MapPin } from "lucide-react";
import { visual } from "@/components/Profissao";

/**
 * Mapa estilizado do DF para o lado direito do topo (só no computador).
 * Não é um mapa exato: é a "rota" da marca passando pelos bairros, com o ícone de uma
 * profissão em cada parada. Nada de perfis de exemplo, para não parecer anúncio falso.
 */
const paradas: { nome: string; slug: string; x: number; y: number; piloto?: boolean }[] = [
  { nome: "Sobradinho", slug: "eletricista", x: 76, y: 14 },
  { nome: "Asa Norte", slug: "pintor", x: 58, y: 32 },
  { nome: "Asa Sul", slug: "diarista", x: 70, y: 52, piloto: true },
  { nome: "Águas Claras", slug: "reparos", x: 36, y: 58, piloto: true },
  { nome: "Taguatinga", slug: "encanador", x: 20, y: 76 },
  { nome: "Gama", slug: "jardinagem", x: 56, y: 86 },
];

// Curva que passa pelas paradas, na ordem (mesmas coordenadas, em uma caixa 100 x 100).
const rota = "M76 14 C70 22 60 24 58 32 S72 44 70 52 S44 52 36 58 S22 68 20 76 S46 90 56 86";

export function MapaRota({ cidades }: { cidades: number }) {
  return (
    <div aria-hidden="true" className="relative hidden aspect-[4/5] w-full max-w-[440px] justify-self-end lg:block" data-revela data-atraso="0.5">
      {/* Fundo do "mapa": um cartão de vidro com quadras e o lago. */}
      <div className="absolute inset-0 overflow-hidden rounded-[40px] bg-white/[.04] ring-1 ring-white/10 backdrop-blur-sm">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <defs>
            <pattern id="quadras" width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M8 0H0V8" fill="none" stroke="rgba(255,255,255,.05)" strokeWidth=".3" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#quadras)" />
        </svg>
      </div>

      {/* A rota pontilhada e o "carro" que corre por ela. */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <path d={rota} fill="none" stroke="rgba(198,244,50,.25)" strokeWidth="2.4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <path d={rota} fill="none" stroke="#C6F432" strokeWidth="2.4" strokeDasharray="2 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="rota-anda" />
      </svg>

      {paradas.map((p, i) => {
        const { Icone, tom } = visual(p.slug);
        return (
          <div key={p.nome} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
            <span data-flutua={0.4 + (i % 3) * 0.3} className="flex flex-col items-center gap-1.5">
              <span
                className="grid h-12 w-12 animate-entra place-items-center rounded-2xl shadow-flutua ring-2 ring-grafite"
                style={{ background: tom, animationDelay: `${0.9 + i * 0.12}s`, transform: `rotate(${(i % 2 ? 1 : -1) * 6}deg)` }}
              >
                <Icone className="h-6 w-6 text-grafite/80" strokeWidth={1.8} />
              </span>
              <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${p.piloto ? "bg-limao text-grafite" : "bg-grafite/80 text-white/80 ring-1 ring-white/10"}`}>
                {p.nome}
              </span>
            </span>
          </div>
        );
      })}

      {/* Selo "perto de você" no canto, com o ponto pulsando. */}
      <div className="absolute left-5 top-5 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-grafite shadow-flutua">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-limao-escuro opacity-60" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-limao-escuro" />
        </span>
        <MapPin className="h-4 w-4 text-grafite/50" />
        <span className="text-xs font-bold">{cidades} cidades do DF e Entorno</span>
      </div>
    </div>
  );
}
